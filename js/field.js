/*
 * field.js: the wallpaper. Farmland seen from above, drawn on the GPU.
 *
 * Two steps keep it cheap:
 *   1. bake():   draw the whole field once into two textures
 *                (colour + sun shadow, surface normal + shading).
 *   2. render(): light those textures. Only this step runs per frame, so day,
 *                night, cloud shadows and the rover's headlights cost very little.
 *
 * All positions are CSS pixels with y pointing down, the same as the DOM.
 */
(() => {
  'use strict';

  const VERT = `#version 300 es
  in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

  const COMMON = `#version 300 es
  precision highp float;
  uniform vec2 uRes;      // CSS px
  uniform float uDpr;     // device px per CSS px
  const vec2 SUN = vec2(-.707, -.707);   // toward the sun, on the ground
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
  }
  float fbm(vec2 p){ float s = 0., a = .5; for(int i=0;i<4;i++){ s += a*noise(p); p = p*2.03 + 17.; a *= .5; } return s; }
  `;

  const BAKE = COMMON + `
  uniform float uS;            // px per design unit
  uniform vec2 uMid;           // where the calm middle strip is centred
  uniform sampler2D uText;     // name mask
  uniform int uTreeN; uniform vec3 uTree[24];
  uniform vec3 uPivot;         // x, y, radius
  layout(location=0) out vec4 oA;   // albedo, sun visibility
  layout(location=1) out vec4 oN;   // normal.xy, occlusion, canopy

  struct Crop { vec3 soil, lo, hi; float w, amp, cover, grain; };

  Crop crop(int k){
    if(k==0) return Crop(vec3(.125,.290,.215), vec3(.160,.365,.250), vec3(.225,.455,.300), 8.0, .46, .86, .60); // standing crop
    if(k==1) return Crop(vec3(.690,.520,.240), vec3(.850,.675,.330), vec3(.945,.810,.500), 6.0, .45, .95, .35); // wheat
    if(k==2) return Crop(vec3(.270,.180,.190), vec3(.400,.270,.255), vec3(.500,.355,.320), 8.0, 1.0, .75, .25); // ploughed loam
    if(k==3) return Crop(vec3(.310,.430,.230), vec3(.500,.690,.320), vec3(.670,.815,.440), 10., .75, .72, .60); // young greens
    if(k==4) return Crop(vec3(.300,.420,.450), vec3(.480,.600,.830), vec3(.660,.745,.925), 7.0, .50, .88, .50); // flax in flower
    if(k==5) return Crop(vec3(.085,.215,.190), vec3(.105,.280,.235), vec3(.145,.350,.285), 11., .52, .88, .50); // cover crop
    return            Crop(vec3(.640,.690,.370), vec3(.800,.835,.500), vec3(.900,.915,.640), 6.5, .34, .94, .30); // mown stubble
  }

  // Rows follow a gentle contour. Returns h (across the rows), s (along them) and the gradient of h.
  void contour(vec2 q, out float h, out float s, out vec2 g){
    const vec2 t = vec2(.9659, -.2588), n = vec2(.2588, .9659);
    s = dot(q, t);
    h = dot(q, n) + 74.*sin(s*.0031 + .55) + 20.*sin(s*.0079 + 2.1);
    g = n + t*(74.*.0031*cos(s*.0031 + .55) + 20.*.0079*cos(s*.0079 + 2.1));
  }

  // Which strip is this? Returns the crop and the distance to the nearest strip edge.
  int strip(float h, out float edge){
    float b[9] = float[9](-432., -372., -346., -286., 262., 322., 346., 420., 470.);
    int   c[10] = int[10](5, 1, 4, 2, 0, 3, 1, 2, 5, 1);
    int k = 0; edge = 1e4;
    for(int i=0;i<9;i++){ if(h > b[i]) k = i+1; edge = min(edge, abs(h - b[i])); }
    return c[k];
  }

  void rows(Crop c, float h, float s, vec2 g, out vec3 col, out vec2 slope, out float ao){
    float r = h / c.w, id = floor(r), f = fract(r);
    float jig = noise(vec2(s*.045, id*7.3)) - .5;
    f = clamp(f + jig*.10, 0., 1.);
    float z = .5 - .5*cos(6.2832*f);
    float leaf = noise(vec2(s/(c.w*.55), id*13.7 + f*2.6));
    float fine = noise(vec2(s/(c.w*.20), h/(c.w*.20)));
    float body = smoothstep(1.-c.cover-.10, 1.-c.cover+.34, z*(1.-c.grain*.5 + c.grain*leaf));
    float tone = clamp(leaf*.65 + fine*.35 + (hash(vec2(id, 3.1))-.5)*.30, 0., 1.);
    col = mix(c.soil, mix(c.lo, c.hi, tone), body);
    slope = -g * (3.1416*sin(6.2832*f)) * c.amp * (.45 + .4*leaf);
    slope += (vec2(noise(vec2(s,h)*.55), noise(vec2(h,s)*.55 + 31.)) - .5) * c.grain * .55;
    ao = mix(.62, 1., z);
  }

  float mask(vec2 p){ return texture(uText, p / uRes).r; }

  void main(){
    vec2 p = vec2(gl_FragCoord.x, uRes.y*uDpr - gl_FragCoord.y) / uDpr;
    vec2 q = (p - uMid) / uS;
    float h, s; vec2 g; contour(q, h, s, g);

    vec3 col; vec2 sl; float ao, sun = 1., edge, canopy = 0.;
    int k = strip(h, edge);
    rows(crop(k), h, s, g, col, sl, ao);

    // Tramlines: the paired wheel tracks a tractor leaves in a standing crop
    if(k==0 || k==5 || k==3){
      float m = abs(fract(h/104. + .5) - .5)*104.;
      float tl = 1. - smoothstep(1.0, 2.2, abs(m - 5.5));
      col = mix(col, crop(k).soil*.92, tl*.8); sl *= 1. - tl*.7;
    }

    // Grass margin between strips
    float mg = 1. - smoothstep(1.6, 3.2, edge);
    vec3 grass = mix(vec3(.16,.30,.19), vec3(.33,.47,.25), noise(q*.7));
    col = mix(col, grass, mg); sl = mix(sl, (vec2(noise(q*.9), noise(q*.9+9.))-.5)*1.2, mg);

    // Farm track along one strip edge
    float tr = h - 262.;
    if(abs(tr) < 13.){
      float road = 1. - smoothstep(8.5, 10.5, abs(tr));
      float rut = 1. - smoothstep(1.4, 3.0, abs(abs(tr) - 5.0));
      vec3 dirt = mix(vec3(.62,.53,.38), vec3(.80,.71,.53), noise(vec2(s*.12, tr*.9)));
      dirt = mix(mix(dirt, vec3(.38,.46,.26), .45*(1.-smoothstep(1.,3.,abs(tr)))), dirt*1.10, rut);
      col = mix(col, dirt, road); sl *= 1. - .85*road; ao = mix(ao, 1., road);
      sl += g * road * (smoothstep(2.,5.,abs(tr)) - smoothstep(5.,8.,abs(tr))) * sign(tr) * .35;
    }

    // Centre-pivot field: rows run in rings
    {
      vec2 d = (p - uPivot.xy) / uS; float R = uPivot.z / uS, r = length(d), a = atan(d.y, d.x);
      if(r < R + 9.){
        float inR = 1. - smoothstep(R - .8, R + .8, r);
        int kc = (a > 1.02 && a < 2.16) ? 1 : ((a >= 2.16 || a < -2.7) ? 3 : 5);
        vec3 c2; vec2 s2; float ao2; vec2 rd = d / max(r, .001);
        rows(crop(kc), r, a*max(r,40.), rd, c2, s2, ao2);
        float wheel = abs(fract(r/62. + .5) - .5)*62.;
        float wt = 1. - smoothstep(.7, 1.7, wheel);
        c2 = mix(c2, crop(kc).soil*.95, wt*.75);
        float e1 = min(min(abs(sin(a-1.02)), abs(sin(a-2.16))), abs(sin(a+2.7)))*r;
        float seam = (1. - smoothstep(.8, 2.2, e1)) * step(4., r);
        c2 = mix(c2, grass*1.05, seam*.8); s2 *= 1. - seam*.6;
        col = mix(col, c2, inR); sl = mix(sl, s2, inR); ao = mix(ao, ao2, inR);
        float rim = 1. - smoothstep(1.8, 3.6, abs(r - R - 3.));
        col = mix(col, vec3(.70,.62,.45), rim*.85); sl *= 1. - rim*.8;
        // Irrigation arm, its towers, and the shadow they throw
        vec2 ad = vec2(cos(1.62), sin(1.62)), an = vec2(-ad.y, ad.x);
        for(int j=0;j<2;j++){
          vec2 e = d - (j==0 ? -SUN*7. : vec2(0.));
          float al = dot(e, ad), ac = dot(e, an);
          float onArm = step(0., al) * step(al, R - 6.);
          float tw = abs(fract(al/62. + .5) - .5)*62.;
          float bar = onArm * max(1. - smoothstep(1.0, 1.9, abs(ac)), (1.-smoothstep(1.6,2.6,tw)) * (1.-smoothstep(6.,7.2,abs(ac))));
          bar = max(bar, 1. - smoothstep(5., 6.4, length(e)));
          if(j==0) sun *= 1. - .55*bar;
          else { col = mix(col, vec3(.86,.89,.88), bar); sl *= 1. - bar; ao = mix(ao, 1., bar); sun = mix(sun, 1., bar); }
        }
      }
    }

    // The name, mown into the crop
    float m0 = mask(p);
    if(m0 > .002 || mask(p + SUN*3.*uS) > .002){
      vec3 c3; vec2 s3; float ao3; vec2 gg = vec2(-g.y, g.x);
      rows(crop(6), s + 9.*sin(h*.01), h, gg, c3, s3, ao3);
      col = mix(col, c3, m0); sl = mix(sl, s3, m0); ao = mix(ao, ao3, m0);
      float sh = 0.;
      for(int i=1;i<=7;i++) sh = max(sh, (1. - mask(p + SUN*float(i)*1.2*uS)) * (1. - float(i)*.06));
      sun *= 1. - .80*sh*m0;
      float lit = (1.-m0) * mask(p + SUN*2.4*uS);
      sl += SUN*lit*1.5; col += lit*.05;
    }

    // Trees: long shadow first, then a canopy built from overlapping crowns
    for(int i=0;i<uTreeN;i++){
      vec3 T = uTree[i]; vec2 d = p - T.xy; float r = T.z;
      if(abs(d.x) > r*3.6 || abs(d.y) > r*3.6) continue;
      float w = fbm(p*.075/uS + float(i)*9.) - .47;
      float al = clamp(dot(d, -SUN), 0., r*1.7);
      float sd = length(d + SUN*al) - r*(.92 - .12*al/(r*1.7) + w*.8);
      sun = min(sun, mix(.16, 1., smoothstep(-2., 3., sd)));
    }
    for(int i=0;i<uTreeN;i++){
      vec3 T = uTree[i]; vec2 d = p - T.xy; float r = T.z, fi = float(i);
      if(dot(d,d) > r*r*1.7) continue;
      float best = -1., cov = 0.; vec2 bn = vec2(0.);
      vec2 jit = (vec2(noise(p*.30/uS + fi), noise(p*.30/uS + fi + 50.)) - .5) * r*.13;
      for(int j=0;j<13;j++){
        float fj = float(j), an = fj*2.39996 + fi*1.7, rr = r*.72*sqrt(fj/12.5);
        float rb = r*mix(.46, .27, fj/12.) * (.88 + .3*hash(vec2(fj, fi)));
        vec2 e = d + jit - vec2(cos(an), sin(an))*rr;
        float dd = dot(e,e)/(rb*rb);
        cov = max(cov, 1. - smoothstep(.90, 1.06, dd));
        if(dd < 1.){ float z = sqrt(1.-dd)*rb + r*.62*(1.-rr/r); if(z > best){ best = z; bn = e/rb; } }
      }
      if(cov > 0.){
        float hz = clamp(best/(r*1.05), 0., 1.), tex = noise(p*.55/uS + fi*3.);
        vec3 lo = vec3(.070,.200,.135), hi = mix(vec3(.265,.470,.235), vec3(.440,.545,.225), hash(vec2(fi, 4.)));
        vec3 tc = mix(lo, hi, clamp(hz*.95 + (tex-.5)*.45, 0., 1.));
        vec2 ts = (bn*.95 + d/r*.75) * 1.35 + (vec2(tex, noise(p*.55/uS + 40.)) - .5)*.9;
        col = mix(col, tc, cov); sl = mix(sl, ts, cov); ao = mix(ao, .45 + .6*hz, cov); sun = mix(sun, 1., cov); canopy = max(canopy, cov);
      }
    }

    // Broad tonal drift so nothing reads as a flat fill
    float drift = fbm(q*.0042 + 3.);
    col *= .90 + .24*drift;

    oA = vec4(pow(clamp(col,0.,1.), vec3(1./1.0)), sun);
    vec3 n = normalize(vec3(sl, 1.6));
    oN = vec4(n.xy*.5 + .5, ao, canopy);
  }`;

  const LIGHT = COMMON + `
  uniform sampler2D uA, uN;
  uniform float uNight, uTime, uLamp, uS;
  uniform vec4 uBot;           // x, y, cos, sin
  out vec4 o;
  void main(){
    vec2 uv = gl_FragCoord.xy / (uRes*uDpr);
    vec2 p = vec2(uv.x, 1.-uv.y)*uRes;
    vec4 A = texture(uA, uv), N = texture(uN, uv);
    vec3 alb = pow(A.rgb, vec3(2.2));
    vec2 nx = N.xy*2.-1.; vec3 n = vec3(nx, sqrt(max(0., 1.-dot(nx,nx))));
    float dusk = 4.*uNight*(1.-uNight);

    // Day: low morning sun from the top left, blue sky fill in the shade
    vec3 L = normalize(vec3(-.62,-.62,.62));
    float nl = max(dot(n, L), 0.) / L.z;
    vec2 cp = p/uS*.0019 + vec2(uTime*.0060, uTime*.0022);
    float cloud = mix(.74, 1., smoothstep(.34, .56, fbm(cp)));
    vec3 sunC = mix(vec3(1.10,1.02,.88), vec3(1.25,.62,.34), dusk);
    vec3 day = alb * (vec3(.24,.30,.37)*N.z + sunC*nl*A.a*cloud*.98) * (1. - .35*dusk);
    day *= 1. + .16*(1. - smoothstep(0., 1.3, length((p/uRes) - vec2(.08,.0))));

    // Night: moonlight, then the rover's headlights raking across the rows
    vec3 M = normalize(vec3(.45,-.60,.72));
    float ml = max(dot(n, M), 0.) / M.z;
    vec3 albN = mix(vec3(.46,.98,1.12)*dot(alb, vec3(.25,.60,.15)), alb, .92);
    vec3 night = albN * (vec3(.020,.038,.066)*N.z + vec3(.106,.132,.160)*ml*mix(.42, 1., A.a));
    if(uLamp > .001){
      vec2 dir = uBot.zw, side = vec2(-dir.y, dir.x);
      vec3 glow = vec3(0.);
      for(int i=0;i<2;i++){
        vec2 o0 = uBot.xy + dir*24. + side*(i==0 ? -11. : 11.);
        vec2 d = p - o0; float r = length(d) + .001; vec2 u = d/r;
        float ca = dot(u, normalize(dir + side*(i==0 ? -.07 : .07)));
        float cone = smoothstep(.80, .985, ca);
        float fall = 1./(1. + r*r/16000.) * smoothstep(520., 140., r);
        float graze = max(dot(n, normalize(vec3(-u, .42))), 0.);
        glow += vec3(1.0,.86,.62) * cone * fall * (.25 + 1.25*graze);
      }
      float rr = length(p - uBot.xy);
      glow += vec3(.9,.72,.55) * .10 * exp(-rr*rr/5200.);
      night += (alb*.86 + .014) * glow * 2.7 * uLamp;
    }

    vec3 c = mix(day, night, smoothstep(0., 1., uNight));
    c = c*(1. + c*.10)/(1. + c*.28);
    c = pow(c, vec3(1./2.2));
    c += (hash(gl_FragCoord.xy*.7) - .5)/255.;
    o = vec4(c, 1.);
  }`;

  function createField(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: true });
    if (!gl) return null;

    const compile = (fs) => {
      const pr = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        gl.attachShader(pr, sh);
      }
      gl.bindAttribLocation(pr, 0, 'a');
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      const u = {};
      for (let i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) {
        const name = gl.getActiveUniform(pr, i).name;
        u[name.replace('[0]', '')] = gl.getUniformLocation(pr, name);
      }
      return { pr, u };
    };

    let bakeP, lightP;
    try { bakeP = compile(BAKE); lightP = compile(LIGHT); }
    catch (e) { console.warn('Wallpaper shader failed, using the still image instead.', e); return null; }

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const tex = () => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    const tA = tex(), tN = tex(), tText = tex(), fb = gl.createFramebuffer();
    const ink = document.createElement('canvas');

    let W = 1, H = 1, dpr = 1, S = 1, scene = null;

    function bake(next) {
      ({ W, H, dpr, S } = next); scene = next;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);

      ink.width = canvas.width; ink.height = canvas.height;
      const c = ink.getContext('2d');
      c.fillStyle = '#000'; c.fillRect(0, 0, ink.width, ink.height);
      c.scale(dpr, dpr); c.fillStyle = '#fff'; c.textBaseline = 'alphabetic';
      for (const l of next.lettering) {
        c.font = l.font;
        if ('letterSpacing' in c) c.letterSpacing = l.tracking || '0px';
        c.fillText(l.text, l.x, l.y);
      }

      gl.bindTexture(gl.TEXTURE_2D, tText);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ink);
      for (const t of [tA, tN]) {
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tA, 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tN, 0);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(bakeP.pr);
      const u = bakeP.u;
      gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uS, S);
      gl.uniform2f(u.uMid, next.mid.x, next.mid.y);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tText); gl.uniform1i(u.uText, 0);
      gl.uniform1i(u.uTreeN, next.trees.length);
      if (next.trees.length) gl.uniform3fv(u.uTree, new Float32Array(next.trees.flatMap((t) => [t.x, t.y, t.r])));
      gl.uniform3f(u.uPivot, next.pivot.x, next.pivot.y, next.pivot.r);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.drawBuffers([gl.BACK]);
      gl.bindTexture(gl.TEXTURE_2D, tText);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      ink.width = ink.height = 1;
    }

    function render({ night, time, lamp, x, y, th }) {
      if (!scene) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(lightP.pr);
      const u = lightP.u;
      gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uS, S);
      gl.uniform1f(u.uNight, night); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uLamp, lamp);
      gl.uniform4f(u.uBot, x, y, Math.cos(th), Math.sin(th));
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tA); gl.uniform1i(u.uA, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tN); gl.uniform1i(u.uN, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    return { bake, render, gl };
  }

  window.Desk = window.Desk || {};
  window.Desk.createField = createField;
})();
