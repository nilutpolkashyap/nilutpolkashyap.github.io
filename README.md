# Nilutpol Kashyap’s portfolio

A portfolio that works like a desktop. The wallpaper is a field, the open windows are obstacles, and a small robot plans its way around them.

It is plain HTML, CSS and JavaScript. There is nothing to install and nothing to build.

## See it on your computer

Open `index.html` in a browser. To run it the way GitHub Pages will, start a local server in this folder and go to <http://localhost:8000>:

```
python3 -m http.server
```

## Put it on GitHub Pages

The site works at either kind of address, because every path in it is relative.

### As the main site, at `nilutpolkashyap.github.io`

This replaces the site that is there now.

1. In the `nilutpolkashyap.github.io` repository, delete the old pages and assets, and copy in everything from this folder, including the hidden file `.nojekyll`.
2. Commit and push. The new site appears after a minute or two.

Links to the old pages keep working: `404.html` sends each one to the window that replaced it, for example `projects.html` to the Projects window.

### As a separate site, at `nilutpolkashyap.github.io/website/`

1. Create an empty public repository called `website` on GitHub.
2. In this folder, run:

   ```
   git init -b main
   git add .
   git commit -m "Portfolio desktop"
   git remote add origin https://github.com/nilutpolkashyap/website.git
   git push -u origin main
   ```

3. On GitHub, open the repository’s **Settings**, then **Pages**. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
4. In `index.html`, change the three addresses under “Link previews” to start with `https://nilutpolkashyap.github.io/website/`.

## Change what it says

All the text is in `content.js`: the introduction, skills, links, projects, talks, writing, jobs and awards. Edit that file and every window, the search and the terminal follow.

- **Add a project:** copy an entry under `projects`, give it a new `slug`, and put its photo in `assets/img/projects`. No photo yet? Use one of the drawings with `art: 'joystick'`, `'robotJoystick'`, `'airGuitar'` or `'turtlebot'` in place of `image`.
- **Add an award:** copy an entry under `awards` and put its photos in `assets/img/awards` as `.webp` files.
- **Add a publication PDF:** put the file in `assets/publications/`, then add or uncomment its `pdf` path in the matching entry under `publications` in `content.js`.
- **Add a publication image:** put the image in `assets/img/publications/`, then add or uncomment its `image` path in the matching publication entry.
- **Something still going on:** leave out `to`, and it reads “now”.

Three things live elsewhere:

- The page title and description, and the short text shown when JavaScript is off, are in `index.html`.
- The picture people see when they share the link is `assets/share.jpg`, 1200 by 630 pixels.
- The portrait is `assets/img/portrait.webp`, cut out on a transparent background.

## Link straight to something

Each window has an address, so you can send someone to one thing:

- `#projects/fusion2urdf`, `#projects/talks`, `#projects/writing/0`
- `#experience`, `#awards`, `#contact`, `#terminal`, `#navigator`

## How it is put together

| File | What it does |
| --- | --- |
| `content.js` | Everything the site says |
| `js/core.js` | Small helpers |
| `js/art.js` | Icons, drawings and the robot |
| `js/field.js` | The wallpaper, drawn on the graphics card |
| `js/rover.js` | The robot: costmap, A* planner, path follower, lidar and docking |
| `js/windows.js` | Moving, snapping, resizing and stacking windows |
| `js/apps/` | One file for each window |
| `js/desk.js` | The desktop: icons, taskbar, Start menu, calendar, settings and the main loop |
| `css/desk.css` | Colours, taskbar, panels and window frames |
| `css/apps.css` | What is inside the windows |

To add an app, copy a small one such as `js/apps/contact.js`, change its `id`, and add it to the list of scripts in `index.html`.

If a visitor’s browser can’t run WebGL, the field becomes a still picture. On slow machines the blur and the moving clouds switch themselves off.

## Credits

- Typefaces: Ubuntu Sans and Ubuntu Sans Mono, © Canonical Ltd. See `assets/fonts/LICENCE.txt`.
- GitHub, LinkedIn, YouTube and Discord marks: [Simple Icons](https://simpleicons.org).
