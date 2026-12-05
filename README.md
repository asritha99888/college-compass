<<<<<<< HEAD
# CollegeCompass – separated prototype source

## Project structure

```text
CollegeCompass_Project/
├── index.html              # Main page shell
├── css/
│   └── styles.css          # All visual styling and responsive layout
├── js/
│   ├── data.js             # Branch catalogue, sample colleges, cutoff placeholders, states
│   ├── state.js            # Shared app state and localStorage save logic
│   └── app.js              # Screens, navigation, branch explorer, college explorer, shortlist
├── assets/
│   ├── images/             # Put verified college/branch images here
│   └── icons/              # Put local icons here
└── README.md               # This guide
```

## Run it

1. Extract the ZIP while keeping the folders together.
2. Open `index.html` in a modern browser.
3. For a local development server, open this folder in VS Code and use the Live Server extension, or run `python -m http.server 8000` from this folder and visit `http://localhost:8000`.

## File responsibilities

- `index.html`: page container and script/style references only.
- `css/styles.css`: typography, colors, cards, grids, forms, responsive rules.
- `js/data.js`: editable branch and college demo data, states and cutoff data seed.
- `js/state.js`: app-wide state variables and browser-local persistence.
- `js/app.js`: UI rendering and all interactive actions.

## Important notes

- This is a frontend prototype. It stores profile, preferences, college edits, resources and cutoff imports in the browser's `localStorage`. It has no production backend, login system, cloud database or live JoSAA/CSAB feed.
- College and placement values included as demo/sample data must be checked against official sources before use.
- The chance labels are only meaningful when valid, matching historical cutoff rows have been imported. They are not admission guarantees or statistically calibrated probabilities.
- Add only college images and senior contact/profile details that you have permission to publish.
- Keep the three JavaScript files loaded in the order shown in `index.html`: `data.js`, then `state.js`, then `app.js`.
=======
# college-compass
>>>>>>> 1a2ea3ac8224fd11ff0bb6c47202742b361c30b6
