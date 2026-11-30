# Welcome modal and skin colour picker

Both were built in the "Apply Figma design system to prototype" thread (26–28 Nov 2026) and are in this folder on the branch `add-welcome-modal-and-colour-picker`, made from the latest `main` (which already has the 27 Nov design system). They are the same code as the [private preview](https://claude.ai/artifact/AAgjR5rhArnxjm1ATD35Ka) as of 28 Nov.

**Not committed or on GitHub yet.** The changes are in the folder but not committed. See "Getting it into the repo" below.

## How to run it

Open a terminal in this folder and run `python3 -m http.server 8000`, then go to http://localhost:8000. Opening `index.html` directly may not work because the app uses JavaScript modules. It needs internet: Three.js loads from cdn.jsdelivr.net.

## Welcome modal

What it does: shows on a new file. Left side is a pink carousel (5 empty slides, dots, moves on every 5 seconds; hidden on small screens). Right side is the pink bird, the title "Welcome to Dollhaus!", the project name field (defaults to "Untitled-1", an empty name also becomes "Untitled-1"), the tool cards (Blender picked by default, then Figma and SketchUp; arrow keys work) and the "Let's build" button, which closes it and starts the tour.

Where the code is:
- `js/new-file-wizard.js`: the modal itself (markup, bird SVG, carousel, name and tool choice). The `SLIDES` constant sets the number of carousel slides.
- `design-system.css`: the section starting `/* ---------- welcome modal` (around line 489 to the end of that block), including light and dark styles.
- `assets/tool-logos/`: the Blender, Figma and SketchUp logos.

Figma: [welcome modal design](https://www.figma.com/design/bAjAkVwzkHtirxNeHlWmCp/MDD_Doll-house?node-id=40000341-16449).

Screenshots: `docs/previews/welcome-modal/` (`welcome-v2-*` is the current two-column design; `welcome-light/dark` is the earlier one-column version).

Still open: what goes on the 5 carousel slides.

## Skin colour picker

What it does: the Skin field on a doll shows colour dots. The last dot (a soft rainbow) opens a "Color picker" card with a saturation/brightness square, a hue bar and a saturation bar. The picked colour goes into the prompt as a hex code, for example "#a67f63 skin". The bottom bar controls saturation, not transparency, because see-through skin makes no sense (Bright still to confirm).

Where the code is:
- `js/doll-haus-ui.js`: `skinPickers()` (adds the rainbow dot to the swatches) and the section starting `/* ---------- colour picker card` (`openPicker`, `drawPicker`).
- `design-system.css`: the sections `/* skin: dots only`, `/* colour picker dot` and `/* colour picker card` (around lines 404–488).

Figma: [picker design](https://www.figma.com/design/bAjAkVwzkHtirxNeHlWmCp/MDD_Doll-house?node-id=40000324-8192), [rainbow icon](https://www.figma.com/design/bAjAkVwzkHtirxNeHlWmCp/MDD_Doll-house?node-id=40000327-8812).

Screenshots: `docs/previews/colour-picker/skin-colour-picker.png` (an earlier version of the card) and `docs/previews/editor-rev3/` (the editor with the new UI, light and dark).

## Getting it into the repo

Three files changed compared with `main`: `design-system.css`, `js/doll-haus-ui.js` and `js/new-file-wizard.js`. Nothing else in the app was touched. The screenshots in `docs/previews/` and this note are new files.

To share it with the team, ask Claude to commit these three files on the `add-welcome-modal-and-colour-picker` branch, push it and open a pull request. Follow the team rules in `CLAUDE.md`: mention in the group chat that `design-system.css` changes, and have a teammate try it before merging.
