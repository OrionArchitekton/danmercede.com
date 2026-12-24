import type { WorkShowcase } from '../types';

export const showcase: WorkShowcase = {
  "slug": "night-chopper",
  "routePath": "/works/night-chopper/",
  "title": "Night Chopper",
  "category": "Personal Project",
  "classification": "personal-project",
  "classificationLabel": "Personal project",
  "tagline": "I built a 3D rescue flying game for my nephews. Somewhere along the way, it became ten missions, two aircraft and a game they could play together.",
  "description": "Night Chopper is a 3D game that runs in the browser. You fly a helicopter or an airplane through ten places, find the people who need a lift, and bring them home. Two people can play together on one computer.",
  "metaDescription": "Night Chopper is a 3D rescue flying game for the browser: ten missions, a helicopter or an airplane, one or two players. A side project for my nephews, open source (MIT).",
  "canonical": "https://www.danmercede.com/works/night-chopper/",
  "repoUrl": "https://github.com/OrionArchitekton/night-chopper",
  "license": "MIT",
  "date": "2026-11-07",
  "ogImage": "/works/night-chopper/media/night-chopper-share.jpg",
  "ogImageAlt": "Two rescue helicopters hover over a landing pad in the ice, in the game Night Chopper",
  "stack": "JavaScript / Three.js / Vite / MIT",
  "provenanceNote": "A personal side project by Dan Mercede; not a commissioned client engagement, and nothing here is for sale.",
  "hasRecordedDemo": true,
  "credibility": "Browser game · JavaScript and Three.js · One or two players · Open source (MIT).",
  "problem": {
    "heading": "Why I made it",
    "body": "Most of what I build is careful and a little serious. This one is for fun. You fly out, find the people who need a lift, and bring them home."
  },
  "whatItDoes": {
    "heading": "How it plays",
    "body": "Pick a helicopter or an airplane and one of ten places, from a harbor at night to a volcano. In the helicopter you hover over a rooftop and let the winch down. The airplane can't hover, so it picks people up on a fly-by. Storms, swinging cargo, drones and a boss get in the way.",
    "paragraphs": [
      "Two people can fly together on one computer, on one keyboard or with controllers. Their call signs are Sunbird and Bluejay. On a phone or tablet there are touch controls for one player."
    ]
  },
  "cta": {
    "primaryLabel": "Play it in your browser",
    "primaryUrl": "https://night-chopper.pages.dev/",
    "secondaryLabel": "View the code on GitHub",
    "secondaryUrl": "https://github.com/OrionArchitekton/night-chopper"
  },
  "recordedDemo": {
    "slug": "night-chopper",
    "title": "Watch a flight",
    "badge": "Recorded flight",
    "posterSrc": "/works/night-chopper/media/night-chopper-demo.jpg",
    "videoSrc": "/works/night-chopper/media/night-chopper-demo.mp4",
    "captionsSrc": "/works/night-chopper/media/night-chopper-demo.vtt",
    "disclosure": "Recorded frame by frame from a local build of version 9.0.0-rc, flown by a script through the game's own controls. No sound. The pilots appear under their call signs.",
    "transcript": "Silent clip, five short flights. Harbor Lights: the helicopter flies to the green ring, holds steady over it, and the winch lifts the survivor. One rescued, two to go. Ember Ridge: through the canyon, with a wingman alongside. Polar Crown: a rescue on the ice, under the northern lights. Neon Crossing with two players: Sunbird and Bluejay, side by side. Stormbreak Caldera, this time by airplane: bank and keep flying.",
    "publishedVideo": null
  },
  "gallery": {
    "heading": "From the game",
    "images": [
      {
        "src": "/works/night-chopper/media/night-chopper-still-1.jpg",
        "alt": "A helicopter hovers over a lit rooftop in a harbor city at night",
        "width": 960,
        "height": 540,
        "caption": "Harbor Lights"
      },
      {
        "src": "/works/night-chopper/media/night-chopper-still-2.jpg",
        "alt": "Two helicopters hover over a landing pad in the ice",
        "width": 1200,
        "height": 675,
        "caption": "Polar Crown"
      },
      {
        "src": "/works/night-chopper/media/night-chopper-still-3.jpg",
        "alt": "Two airplanes fly over a glowing volcano crater",
        "width": 1200,
        "height": 675,
        "caption": "Stormbreak Caldera"
      }
    ]
  },
  "quickstart": {
    "heading": "Run it on your computer",
    "intro": "You need Node.js 22.12 or newer. The first command downloads the game, about 220 MB, and the last one starts it, on your computer only. Installed, it takes about 460 MB on disk. On Windows, use the Command Prompt and run the lines one at a time, without the && at the end; go on only when a line ends without an error. Then open http://127.0.0.1:3000 in a browser.",
    "blocks": [
      {
        "title": "Download, build and start",
        "command": "git clone https://github.com/OrionArchitekton/night-chopper.git &&\ncd night-chopper &&\nnpm ci &&\nnpm run build &&\nnpx vite preview --host 127.0.0.1 --port 3000 --strictPort"
      },
      {
        "title": "Start it again later",
        "note": "in the night-chopper folder",
        "command": "npx vite preview --host 127.0.0.1 --port 3000 --strictPort"
      }
    ],
    "outro": "If it says that port 3000 is in use, close the other program, or use another number in the command and in the browser address."
  },
  "commands": [],
  "differentiators": {
    "heading": "What is in it",
    "points": [
      {
        "title": "Ten missions",
        "body": "Harbor Lights, Neon Crossing, Afterlight, Ember Ridge, Frostline, Dawn Citadel, Rainfall Basin, Wildfire Reach, Polar Crown and Stormbreak Caldera. The first asks you to bring back three people, the last one twelve."
      },
      {
        "title": "Two pilots",
        "body": "Sunbird holds a steadier hover and has a slightly quicker winch. Bluejay gets its boost back a little sooner. A second player can join in the middle of a flight."
      },
      {
        "title": "Three levels of difficulty",
        "body": "Rookie, Pilot and Ace. Rookie forgives the most and helps the most with aiming."
      },
      {
        "title": "It stays in your browser",
        "body": "No account and no ads. Progress is saved in the browser you play in and is not sent anywhere."
      },
      {
        "title": "Its own look and sound",
        "body": "The aircraft, the cities, the music and the sounds were made for this game. The repository lists where every piece comes from and its license."
      },
      {
        "title": "Tested like everything else",
        "body": "More than 800 automated tests cover flying, rescues, saved games and playing in pairs. A side project still gets tests."
      }
    ]
  },
  "links": [
    {
      "label": "GitHub repository",
      "url": "https://github.com/OrionArchitekton/night-chopper",
      "primary": true
    },
    {
      "label": "All builds on /works",
      "url": "/works"
    }
  ],
  "footerNote": "Game code released under MIT. Built by Dan Mercede."
};

export default showcase;
