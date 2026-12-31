/*
 * content.js: everything the site says. Edit this file; the desktop rebuilds itself from it.
 *
 *   - Dates are 'YYYY-MM'. Leave `to` out for something that is still going on.
 *   - Images are paths from this folder. A project without a photo can name a drawing with `art`.
 *   - To add a project, talk, post or award, copy an existing entry and change it.
 */
window.CONTENT = {

  person: {
    name: 'Nilutpol Kashyap',
    firstName: 'Nilutpol',
    handle: 'nilutpol',                          // user name in the terminal prompt
    role: 'Robotics engineer',
    lettering: ['NILUTPOL', 'KASHYAP'],          // mown into the field, one entry per line
    headline: 'Hi, I’m Nilutpol.',
    intro: 'I’m a robotics engineer and graduate researcher at WPI, exploring aerial manipulation, embodied AI, and robot safety through LLMs, vision-language-action models, and Control Barrier Functions. I like to break and make things.',
    portrait: 'assets/img/portrait.webp',
    pronunciation: 'assets/audio/name.mp3',
    story: [
      'I built my first robot in September 2015 and have been at it since. From 2023 to 2026 I was a robotics engineer at Acceleration Robotics, I worked on autonomous navigation for agricultural robots, deploying to physical hardware and using ROS 2 and NVIDIA Isaac Sim for development and simulation. Alongside that I was an Intel Edge Software Innovator, exploring Intel’s edge AI tools and moderating the Awesome OpenVINO list on GitHub.',
      'I am doing my Master\'s degree in Robotics Engineering at Worcester Polytechnic Institute, focusing on aerial manipulation, embodied AI, and robot safety through LLMs, vision-language-action models, and Control Barrier Functions.',
      'My Bachelor\'s degree is in Computer Science and Engineering, with a specialization in AI and machine learning. The areas I know best are SLAM, path planning, motion planning and computer vision.',
      'I was also on the organizing team for ROSCon India in 2023, 2024 and 2025.',
    ],
    hobbies: ['Hardware Tinkering', 'Chess', 'Guitar', 'Ice-Skating'],
  },

  skills: [
    { label: 'Languages', items: ['C++', 'Python', 'Matlab'] },
    { label: 'Robotics', items: ['ROS', 'ROS 2', 'micro-ROS', 'NVIDIA Isaac Sim', 'Gazebo', 'RViz'] },
    { label: 'Vision and ML', items: ['OpenCV', 'PyTorch', 'TensorFlow', 'Keras', 'OpenVINO', 'TensorRT'] },
    { label: 'Hardware', items: ['Jetson Xavier NX', 'Raspberry Pi', 'Arduino', 'ZED 2', 'OAK-D'] },
    { label: 'Tools', items: ['Git', 'Docker', 'ESP-IDF', 'PyQt5'] },
    { label: 'Web', items: ['HTML', 'CSS', 'JavaScript'] },
  ],

  links: [
    { name: 'LinkedIn', icon: 'linkedin', handle: 'in/nilutpolkashyap', url: 'https://www.linkedin.com/in/nilutpolkashyap/', main: true },
    { name: 'GitHub', icon: 'github', handle: 'nilutpolkashyap', url: 'https://github.com/nilutpolkashyap', main: true },
    { name: 'YouTube', icon: 'youtube', handle: '@nilutpolsrobotlab', url: 'https://www.youtube.com/@nilutpolsrobotlab', main: true },
    { name: 'Discord', icon: 'discord', handle: 'Open my profile', url: 'https://discordapp.com/users/601428643553607690', main: true },
    { name: 'Hackster.io', url: 'https://www.hackster.io/nilutpolkashyap' },
    { name: 'Devpost', url: 'https://devpost.com/nilutpol_kashyap' },
    { name: 'Medium', url: 'https://medium.com/@nilutpolkashyap' },
    { name: 'Instructables', url: 'https://www.instructables.com/member/nilutpolkashyap/' },
    { name: 'Devfolio', url: 'https://devfolio.co/@nilutpolkashyap' },
    { name: 'The Construct', url: 'https://app.theconstructsim.com/nkelectronicshlnp/' },
  ],

  projects: [
    {
      slug: 'fusion2urdf',
      title: 'fusion2urdf plugin',
      summary: 'Exports a robot designed in Fusion 360 as a URDF, ready to use with ROS and ROS 2 in Gazebo Classic and Gazebo Sim.',
      tags: ['Fusion 360', 'URDF', 'ROS 2', 'Gazebo'],
      image: 'assets/img/projects/fusion2urdf.webp',
      links: [{ label: 'GitHub', url: 'https://github.com/nilutpolkashyap/fusion2urdf' }],
    },
    {
      slug: 'micro-ros-robot',
      title: 'micro-ROS robot and joystick',
      summary: 'A differential-drive robot running ROS 2, driven from an M5Core2 joystick that talks to it over micro-ROS.',
      tags: ['micro-ROS', 'ROS 2', 'M5Core2'],
      art: 'robotJoystick',
      links: [
        { label: 'GitHub', url: 'https://github.com/nilutpolkashyap/micro-ros-robot-and-joystick' },
        { label: 'Video', url: 'https://youtu.be/-686XPpR77o' },
      ],
    },
    {
      slug: 'gesture-robot',
      title: 'Gesture control robot',
      summary: 'Tilt an M5Stack ESP32 board in your hand and the robot follows. Pictured is the build that won Best Hardware Hack at HackNYU 2022.',
      tags: ['ESP32', 'M5Stack', 'Gesture control'],
      image: 'assets/img/projects/gesture-robot.webp',
      links: [
        { label: 'Write-up', url: 'https://www.hackster.io/nilutpolkashyap/gesture-control-robot-3cf36d' },
        { label: 'GitHub', url: 'https://github.com/nilutpolkashyap/esp32_gesture_controlled_robot' },
        { label: 'Video', url: 'https://youtu.be/8N5QnSPLmAM' },
      ],
    },
    {
      slug: 'smartwatch',
      title: 'ESP32 smartwatch',
      summary: 'A smartwatch built on the Waveshare ESP32-S3 development board, with an interface made in SquareLine Studio and LVGL.',
      tags: ['ESP32-S3', 'LVGL', 'SquareLine Studio'],
      image: 'assets/img/projects/smartwatch.webp',
      links: [
        { label: 'GitHub', url: 'https://github.com/nilutpolkashyap/esp32s3-smartwatch' },
        { label: 'Videos', url: 'https://youtube.com/playlist?list=PLS0KTyMEwIDgkiFz0CoxG3WPUxODmC258' },
      ],
    },
    {
      slug: 'air-guitar',
      title: 'Air guitar',
      summary: 'Play the guitar without holding one. Hand gestures do the work of the strings.',
      tags: ['Computer vision', 'Gesture control'],
      art: 'airGuitar',
      links: [
        { label: 'GitHub', url: 'https://github.com/nilutpolkashyap/air_guitar' },
        { label: 'Video', url: 'https://youtu.be/jAbdUZQsDHc' },
      ],
    },
    {
      slug: 'micro-ros-joystick',
      title: 'micro-ROS touch joystick',
      summary: 'A touchscreen joystick on the M5Stack Core2 that publishes to ROS 2 Humble through micro-ROS.',
      tags: ['micro-ROS', 'ROS 2 Humble', 'ESP32'],
      art: 'joystick',
      links: [
        { label: 'GitHub', url: 'https://github.com/nilutpolkashyap/esp32_microros_joystick' },
        { label: 'Video', url: 'https://youtu.be/nms6NuD5KsU' },
      ],
    },
  ],

  openSource: [
    { repo: 'stereolabs/zed-sdk', title: 'Changes to the TensorRT YOLOv5 examples', ref: 'Pull request #497', url: 'https://github.com/stereolabs/zed-sdk/pull/497' },
    { repo: 'stereolabs/zed-yolo', title: 'Updated the ZED YOLO examples for C++ and Python', ref: 'Pull request #53', url: 'https://github.com/stereolabs/zed-yolo/pull/53' },
    { repo: 'Eleobert/dbscan', title: 'Refactored the code to use OOP in C++ and added comments', ref: 'Pull request #3', url: 'https://github.com/Eleobert/dbscan/pull/3' },
    { repo: 'MehmetOKUYAR/Yolo-Object-Detection-and-Distance-Measurement-with-Zed-camera', title: 'Added command-line arguments to zed.py', ref: 'Pull request #3', url: 'https://github.com/MehmetOKUYAR/Yolo-Object-Detection-and-Distance-Measurement-with-Zed-camera/pull/3' },
    { repo: 'nilutpolkashyap/fusion2urdf', title: 'Export URDF from Fusion 360 for ROS, ROS 2 and Gazebo', ref: 'Fork', url: 'https://github.com/nilutpolkashyap/fusion2urdf' },
  ],

  writing: [
    {
      title: 'Running ROS 2 with Docker on Raspberry Pi: an optimized performance guide',
      summary: 'How to optimize and run ROS 2 with Docker on a Raspberry Pi.',
      where: 'Hackster.io', image: 'assets/img/writing/rpi-docker-optimization.webp',
      url: 'https://www.hackster.io/nilutpolkashyap/running-ros-2-with-docker-on-raspberry-pi-d7d079',
    },
    {
      title: 'Setting up Raspberry Pi for ROS 2 with Docker: a headless configuration guide',
      summary: 'Setting up a Raspberry Pi for ROS 2 inside Docker containers, with no screen attached.',
      where: 'Hackster.io', image: 'assets/img/writing/rpi-docker-setup-guide.webp',
      url: 'https://www.hackster.io/nilutpolkashyap/setting-up-raspberry-pi-for-ros-2-with-docker-8b4d1c',
    },
    {
      title: 'Setting up TurtleBot3 simulation in ROS 2 Humble Hawksbill',
      summary: 'Step by step, on Ubuntu 22.04.',
      where: 'Medium', art: 'turtlebot',
      url: 'https://medium.com/@nilutpolk/setting-up-turtlebot3-simulation-in-ros-2-humble-hawksbill-70a6fcdaf5de',
    },
  ],

  publications: [
    {
      title: 'LTRACN: A Method for Single Human Activity Recognition',
      authors: 'Prashant Sharma, Amartya Mishra, Nilutpol Kashyap, Muheed Muzamil, Rahul Singh Rawat, Ali Imam Abidi and Lokendra Singh Umrao',
      venue: 'Intelligent Systems and Smart Infrastructure, 2023',
      url: 'https://www.taylorfrancis.com/chapters/edit/10.1201/9781003357346-4/ltracn-method-single-human-activity-recognition-prashant-sharma-amartya-mishra-nilutpol-kashyap-muheed-muzamil-rahul-singh-rawat-ali-imam-abidi-lokendra-singh-umrao',
      image: 'assets/img/publications/ltracn.webp', // Uncomment after adding an image.
      pdf: 'assets/publications/ltracn.pdf',
    },
  ],

  talks: [
    {
      title: 'Talk to Your Robot: Building AI-Powered Voice and Vision Agents with ROS 2',
      event: 'ROSCon India 2025, Pune', date: '2025-12', kind: 'Talk',
      image: 'assets/img/talks/roscon-2025.webp', url: 'https://www.rosconindia.in/schedule',
    },
    {
      title: 'Application of Vision Language Models with ROS 2',
      event: 'ROS Meetup Lagos 2024', date: '2024-05', kind: 'Workshop',
      image: 'assets/img/talks/lagos-2024.webp', url: 'https://discourse.ros.org/t/ros-meetup-lagos/37547',
    },
    {
      title: 'Internet Controlled Teleoperation Robot using Raspberry Pi',
      event: 'Techniche Tech Expo 2022, IIT Guwahati', date: '2022-09', kind: 'Demo',
      image: 'assets/img/awards/internet-controlled-teleoperation-robot1.webp',
    },
    {
      title: 'Using Firebase Realtime Database to Control Robots Remotely over the Internet',
      event: 'ROS Developers Day 2022', date: '2022-06', kind: 'Talk',
      image: 'assets/img/talks/ros-dev-day-2022.webp', url: 'https://www.theconstruct.ai/ros-developers-day-2022/',
    },
    {
      title: 'Organizing team, ROSCon India 2025',
      event: 'ROSCon India 2025', date: '2025-12', kind: 'Organizer',
      image: 'assets/img/talks/roscon-india-2025.webp', url: 'https://www.rosconindia.in/',
    },
    {
      title: 'Organizing team, ROSCon India 2024',
      event: 'ROSCon India 2024', kind: 'Organizer',
      image: 'assets/img/talks/roscon-india-2024.webp', url: 'https://www.rosconindia.in/',
    },
    {
      title: 'Organizing team, ROSCon India 2023',
      event: 'ROSCon India 2023', kind: 'Organizer',
      image: 'assets/img/talks/roscon-india-2023.webp', url: 'https://www.rosconindia.in/',
    },
    {
      title: 'Quoted in “What Is ROS?”',
      event: 'Built In', kind: 'Press',
      image: 'assets/img/talks/built-in.webp', url: 'https://builtin.com/articles/what-is-ros',
    },
  ],

  experience: [
    {
      track: 'work', org: 'Acceleration Robotics', role: 'Robotics Engineer', from: '2023-08', to: '2026-02', place: 'Pune, India',
      points: ['Deployed autonomous navigation for agricultural robots in NVIDIA Isaac Sim and ROS 2', 'Part of the organizing team for ROSCon India in 2023, 2024 and 2025'],
      skills: ['ROS 2', 'NVIDIA Isaac Sim', 'Behavior trees', 'Navigation', 'C++'],
    },
    {
      track: 'work', org: 'Intel', role: 'Edge Software Innovator', from: '2023-09', to: '2025-11', place: 'Remote, India',
      points: ['Moderated the Awesome OpenVINO repository on GitHub'],
      skills: ['OpenVINO', 'Quantization', 'Large language models', 'Transformers'],
      link: { label: 'Awesome OpenVINO', url: 'https://github.com/openvinotoolkit/awesome-openvino' },
    },
    {
      track: 'work', org: 'Riyadh Dynamics', role: 'Robotics Software Engineer', from: '2023-04', to: '2023-08', place: 'Remote',
      points: [], skills: ['ROS 2', 'NVIDIA Isaac Sim', 'Behavior trees', 'Navigation', 'C++'],
    },
    {
      track: 'work', org: 'Solaris Robots India (Jetbrain)', role: 'Robotics Software Intern', from: '2022-04', to: '2022-07', place: 'Gurgaon, India',
      points: [
        'Trained a YOLOv5 model for object detection on a custom annotated dataset',
        'Integrated the model with an OAK-D Lite camera for detection and depth estimation',
        'Converted it to TensorRT for GPU-accelerated inference on Jetson Xavier devices',
        'Combined a ZED 2 camera with the TensorRT detector to measure object depth from point clouds',
        'Fed those point clouds into ROS 2 Navigation for autonomous driving and object detection',
        'Built Docker images of the detection and depth pipeline for production deployment on Jetson Xavier',
      ],
      skills: ['ROS 2', 'C++', 'TensorRT', 'Computer vision'],
    },
    {
      track: 'work', org: 'Tech-in-Farm, IIT Kharagpur', role: 'Research and Development Intern', from: '2021-11', to: '2022-04', place: 'Remote, India',
      points: [
        'Wrote software that pulls local weather conditions from weather APIs',
        'Implemented an algorithm that works out how much water plants need from sensor data, deployed on a Raspberry Pi 4',
        'Developed a recommender that suggests the best-suited crops from weather and sensor data',
      ],
      skills: ['Python', 'Internet of Things', 'Machine learning'],
    },
    {
      track: 'work', org: 'Zarp Labs', role: 'Robotics Developer Intern', from: '2021-06', to: '2021-09', place: 'Remote, India',
      points: [
        'Helped design and develop a robot in Gazebo simulation',
        'Implemented ROS-based autonomous navigation and path planning on it',
        'Created a web dashboard for sending control signals over ROS',
      ],
      skills: ['ROS', 'Python', 'Simulation'],
    },
    {
      track: 'study', org: 'Worcester Polytechnic Institute', role: 'M.S., Robotics Engineering', from: '2026-08', to: '2028-05', place: 'Worcester, MA, USA',
      points: [
        'GPA 4.0 out of 4.0',
        'Graduate Researcher at Aerial Robotics Lab, working under the supervision of Professor Guanrui Li.',
        'Courses included Robot Control, Vision-Based Robotic Manipulation, and Reinforcement Learning',
      ],
      skills: ['Robotics', 'Machine Learning', 'Computer Vision', 'ROS 2'],
    },
    {
      track: 'study', org: 'Sharda University', role: 'B.Tech, Computer Science and Engineering', from: '2018-09', to: '2022-05', place: 'Greater Noida, India',
      points: [
        'Specialized in artificial intelligence and machine learning, CGPA 8.29 out of 10',
        'Courses included Robotics and Intelligent Systems, Deep Learning, Computer Vision, Digital Image Processing and Pattern Recognition',
      ],
      skills: [],
    },
    {
      track: 'volunteer', org: 'Robotics and Automation Club', role: 'Coordinator', from: '2019-01', to: '2021-12', place: 'Sharda University',
      points: [
        'Secured USD 600 in sponsorship from Texas Instruments and e-Yantra, IIT Bombay',
        'Ran weekly or bi-weekly training for a team of 10 to 12, and workshops for groups of 50, on programming, design, microcontrollers and simulation',
        'Represented the club at national and international competitions and handled the logistics from registration to travel',
      ],
      skills: [],
    },
    {
      track: 'volunteer', org: 'Google Developer Students Club', role: 'Core Team Member', from: '2019-03', to: '2020-12', place: 'Sharda University',
      points: [
        'Organized and taught weekend classes in machine learning, data structures, algorithms and computer vision to 50 students',
        'Guided students through their Google Solution Challenge submissions',
        'Taught classes for students in government schools',
      ],
      skills: [],
    },
    {
      track: 'volunteer', org: 'The Uplift Project', role: 'Machine Learning Mentor', from: '2020-06', to: '2020-08', place: 'Remote, India',
      points: ['Ran a two-month online workshop on machine learning and computer vision', 'Helped students publish and document their projects on GitHub'],
      skills: [],
    },
  ],

  // `img` names files in assets/img/awards, without the .webp
  awards: [
    { prize: 'Early Bird Prize', event: 'Electronic Wings Project Challenge 2024', date: '2024-08', project: 'Busy Light: Work Mode Indicator', url: 'https://www.electronicwings.com/users/NilutpolKashyap/projects/4234/busy-light---work-mode-indicator', img: ['busy-light2', 'busy-light1'] },
    { prize: 'First Overall', event: 'Hardware Hackfest 2023', date: '2023-04', project: 'Desk Bot Companion', url: 'https://devpost.com/software/desk-bot-companion', team: true, img: ['desk-bot-companion1', 'desk-bot-companion2'] },
    { prize: 'First Overall', event: 'Hack from the Past 2', date: '2022-10', project: 'Air Drum Sticks', url: 'https://devpost.com/software/air-drum-sticks', team: true, img: ['air-drum-sticks1', 'air-drum-sticks2'] },
    { prize: 'Best Decade Hack', event: 'Hack from the Past 2', date: '2022-10', project: 'Air Drum Sticks', url: 'https://devpost.com/software/air-drum-sticks', team: true, img: ['air-drum-sticks2', 'air-drum-sticks1'] },
    { prize: 'First Overall', event: 'Hack And Snack 2022', date: '2022-10', project: 'Who Ate My Cookies???', url: 'https://devpost.com/software/motion-detection-1pvsxq', team: true, img: ['who-ate-my-cookies2', 'who-ate-my-cookies1'] },
    { prize: 'Early Bird Prize', event: 'Electronic Wings Project Challenge 2022', date: '2022-10', project: 'Gesture Control Robot', url: 'https://www.electronicwings.com/users/NilutpolKashyap/projects/1963/gesture-control-robot', img: ['gesture-control1', 'gesture-control2'] },
    { prize: 'Early Birds Prize', event: '2022 China-US Young Maker Competition', date: '2022-08', project: 'Busy Light: Work Mode Indicator', url: 'https://www.hackster.io/hlnp-robotics/busy-light-work-mode-indicator-73b2bb', img: ['work-mode-indicator2', 'work-mode-indicator1'] },
    { prize: 'Best Hardware Hack', event: 'Citrus Hack 2022', date: '2022-04', project: 'Internet Controlled Teleoperation Robot', url: 'https://devpost.com/software/internet-controlled-teleoperation-robot', team: true, img: ['internet-controlled-teleoperation-robot1', 'internet-controlled-teleoperation-robot2'] },
    { prize: 'Third Overall', event: 'Lights, Camera, Hacktion! II', date: '2022-04', project: 'Gesture Controlled Media Player', url: 'https://devpost.com/software/gesture-controlled-media-player', team: true, img: ['gesture-controlled-media-player2', 'gesture-controlled-media-player1'] },
    { prize: 'Best Use of Google Cloud', event: 'Lights, Camera, Hacktion! II', date: '2022-04', project: 'Gesture Controlled Media Player', url: 'https://devpost.com/software/gesture-controlled-media-player', team: true, img: ['gesture-controlled-media-player1', 'gesture-controlled-media-player2'] },
    { prize: 'Best Hardware Hack', event: 'SFHacks 2022', date: '2022-03', project: 'Body Posture Analyzer', url: 'https://devpost.com/software/body-posture-analyzer', team: true, img: ['body-posture-analyzer1', 'body-posture-analyzer2'] },
    { prize: 'Most Messy Portfolio', event: 'Power Up Hacks', date: '2022-03', project: 'Busy Light', url: 'https://devpost.com/software/busy-light', team: true, img: ['busy-light1', 'busy-light2'] },
    { prize: 'Best Hardware Hack', event: 'HackNYU 2022', date: '2022-02', project: 'Gesture Control Bot', url: 'https://devpost.com/software/gesture-control-bot', team: true, img: ['gesture-control-bot1', 'gesture-control-bot2'] },
    { prize: 'Best Hardware Hack', event: 'CUHackIt 2022', date: '2022-01', project: 'Better-y Care: Automated Laptop Charge Monitor', url: 'https://devpost.com/software/better-y-care-automated-laptop-charge-monitor', team: true, img: ['better-y-care2', 'better-y-care1'] },
    { prize: 'Second Runner-up', event: '1st IoT Creation Competition 2022', date: '2022-01', project: 'Cloud Based Plant Monitoring', img: ['iot-creation-competion1', 'iot-creation-competion2', 'iot-creation-competion3'] },
    { prize: 'Early Bird Prize', event: 'Electronic Wings Project Challenge 2021', date: '2021-12', project: 'IoT Plant Monitoring with Live Dashboard and Display LCD', url: 'https://www.electronicwings.com/users/NilutpolKashyap/projects/1293/iot-plant-monitoring-with-live-dashboard-and-display-lcd', img: ['iot-plant-monitoring-with-live1', 'iot-plant-monitoring-with-live2'] },
    { prize: 'Best Hardware Hack', event: 'Hack The Mountains 2.0', date: '2021-06', project: 'Smart IoT Plant Monitoring with Live Dashboard', url: 'https://devfolio.co/projects/smart-iot-plant-monitoring-with-live-dashboard-44f4', img: ['smart-iot-plant-monitoring2', 'smart-iot-plant-monitoring1'] },
    { prize: 'Runner-up, Environment Hack', event: 'SigmaHacks 3.0', date: '2021-06', project: 'Smart IoT Plant Monitoring System with Live Dashboard', url: 'https://devpost.com/software/smart-iot-plant-monitoring-system-with-live-dashboard', img: ['smart-iot-plant-monitoring-system1', 'smart-iot-plant-monitoring-system2'] },
    { prize: 'Early Birds Prize', event: '2021 China-US Young Maker Competition', date: '2021-06', project: 'Smart IoT Plant Monitoring with Live Dashboard and Display LCD', url: 'https://www.hackster.io/nilutpolkashyap/iot-plant-monitoring-with-live-dashboard-and-display-lcd-8404b9', img: ['live-dashboard2', 'live-dashboard1'] },
    { prize: 'Top 8 Hardware Finalist', event: 'MakeHarvard 2021', date: '2021-02', project: 'Raspberry Pi Based Smart Hydroponics Farming System', url: 'https://nilutpolkashyap.blogspot.com/2021/02/makeharvard-2021-raspberry-pi-based.html', img: ['raspberry-pi-based3', 'raspberry-pi-based2', 'raspberry-pi-based1'] },
    { prize: 'Top 100, Phase 1', event: '2020 Vision Hack', date: '2021-02', img: ['tensorflow-v-openvino1'] },
    { prize: 'Best Hardware Hack', event: 'CUNY Hackathon 2021', date: '2021-01', project: 'Arduino Wall Following Robot', url: 'https://devpost.com/software/project-iyw1vo', img: ['arduino-wall-following-robot1', 'arduino-wall-following-robot2'] },
    { prize: 'First Prize, Essay', event: 'NEP 2020 Online Robotics Conference', date: '2021-01', project: 'Robotics for National Education Policy 2020', img: ['nep-conference1'] },
    { prize: 'Early Submission Prize', event: 'Deep Learning Superhero Challenge 2020', date: '2020-10', project: 'Person and Face Detection using Intel OpenVINO Toolkit', url: 'https://www.hackster.io/nilutpolkashyap/person-and-face-detection-using-intel-openvino-toolkit-24250c', img: ['person-and-face-detection1', 'person-and-face-detection2'] },
    { prize: 'Semi-finalist', event: 'India Innovation Challenge Design Contest 2019', date: '2020-01', project: 'Automated Food Waiting System in Restaurants', lead: true, img: ['iicdc1', 'iicdc4', 'iicdc3'] },
    { prize: 'Bonus Prize', event: 'NXP HoverGames Challenge 2', date: '2020-01', project: 'Object Detection using MobileNet Single Shot Detector', url: 'https://www.hackster.io/nilutpolkashyap/object-detection-using-mobilenet-single-shot-detector-99d02d', img: ['single-shot-detector2', 'single-shot-detector1'] },
    { prize: 'Scholarship', event: 'Shiksha Learn & Intern 2.0', date: '2019-12', project: 'Digital marketing', lead: true, img: ['shiksha1'] },
    { prize: 'First Prize', event: 'Maze Runner Robotics Competition', date: '2019-12', project: 'Maze Runner Robot', lead: true, img: ['maze-robot1', 'maze-robot3', 'maze-robot4', 'maze-robot2'] },
    { prize: 'First Runner-up', event: 'Obstacle Avoiding Robotics Competition', date: '2019-10', project: 'Wall Following Robot', url: 'https://youtube.com/shorts/FWViDz9dd6Y', lead: true, img: ['obstacle-robot2', 'obstacle-robot1', 'obstacle-robot3'] },
  ],
};
