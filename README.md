# Harrow Lane

Harrow Lane is a browser-based, first-person investigation game set across four atmospheric cases. Explore rain-soaked streets, docks, a hotel, and the riverside Shallows; inspect evidence; interview witnesses; connect clues on a deduction board; and file a final report.

## Cases

1. **Harrow Lane** - Investigate a killing outside The Lantern and uncover a police corruption trail.
2. **Dead Signal** - Reconstruct a hotel blackout and determine what happened in Room 204.
3. **Glass & Iron** - Follow evidence through Calder Slip Docks and a shipment hidden in plain sight.
4. **Slack Water** - Race a rising tide to learn what happened to Maud Ellery and protect the Shallows.

## Features

- First-person 3D exploration powered by a vendored Three.js build
- Four playable investigations with witnesses, evidence, deductions, and reports
- Interactive evidence inspection and deduction board
- Dynamic rain, lighting, shadows, water, and spatial audio
- Adjustable jazz, rain, thunder, effects, and master audio levels
- Keyboard and basic touch movement controls
- Fully self-contained HTML, CSS, JavaScript, and audio assets

## Run Locally

Serve the repository directory with any static web server. For example:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

Opening `index.html` directly may prevent browser features such as ES modules from loading consistently, so using a local server is recommended.

## Controls

- `W`, `A`, `S`, `D` - Move
- Mouse - Look
- `Shift` - Move faster
- `Q` / `R` - Turn
- `E` - Interact
- `P` - Open the map or wait where available
- `Tab` / `N` - Open the deduction board
- `F` - File a report
- `J` - Open the sound desk
- `M` - Mute
- `V` - Inspect shadows
- `H` - Change haze
- `Esc` - Close the current panel

## Project Files

- `index.html` - Game markup and embedded audio data
- `styles.css` - Game interface and responsive styling
- `game.js` - Cases, scenes, interactions, rendering, audio, and game logic
- `three.js` - Vendored Three.js r182 browser build

## Browser Support

Use a current desktop browser with WebGL and Web Audio support. Hardware acceleration is recommended for the best visual quality.
