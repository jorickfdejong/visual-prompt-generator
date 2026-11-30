# MDD_BHD project history

A summary of what Bright asked for and what was decided in the Claude project "MDD_BHD", from 24 to 30 November 2026. The chats themselves can't be moved, so this file keeps the important parts.

## The project in one line

Doll Haus (repo: `jorickfdejong/visual-prompt-generator`) is a design research prototype about AI-assisted design. You pose dolls and props in a 3D scene, frame a shot, and export a prompt plus reference images for an image generator. The research goal is to keep human iteration in the design process while cutting how often images have to be regenerated, to lower the environmental footprint.

## Presentation-board text (final)

Bright's two paragraphs, kept word for word:

> With the rise of generative AI, designers are increasingly adopting AI tools to create visual content more efficiently. However, design is inherently an iterative process, and designers often rely on visual thinking rather than purely textual descriptions to develop and communicate their ideas.
>
> Text-based prompting can make it difficult for designers to fully articulate their visual intentions, leading to repeated image generation and refinement.

Closing paragraph on sustainability:

> Iteration supports human agency and creative autonomy, yet every regeneration consumes energy and adds to the carbon footprint. This project explores how AI-assisted design can preserve creative iteration while minimizing its environmental impact.

One-line version, if needed: *How might AI-assisted design preserve creative iteration while reducing its environmental cost?*

## Timeline

### 24 Nov: Getting the repo

- The repo lives under Jorick's GitHub account (`jorickfdejong/visual-prompt-generator`), not Bright's. It was added to the Claude project.
- It's plain JavaScript and Three.js with no build step. The live version of `main` is at https://jorickfdejong.github.io/visual-prompt-generator/. Locally, open `index.html` or run `tools/serve.ps1`.
- A copy was put in `~/Documents/visual-prompt-generator` on Bright's MacBook Air. Finishing it needs a Terminal command, because Claude wasn't allowed to delete files there and git needs to delete its own lock files:

  ```
  cd ~/Documents/visual-prompt-generator && find .git -name '*lock*' -delete && git config remote.origin.fetch '+refs/heads/*:refs/remotes/origin/*' && git fetch origin && git checkout -f -B main origin/main && git branch -u origin/main && rm -f ../visual-prompt-generator.bundle
  ```

- PR #1 "Add team workflow rules" (a `CLAUDE.md` for the three-person team) was merged into `main` that day. A teammate branch `user-feedback-round` added stretching, easier navigation, a tutorial and a new export window.

### 26 Nov: Applying the Figma design system

- Bright's Figma file: [MDD_Doll-house](https://www.figma.com/design/bAjAkVwzkHtirxNeHlWmCp/MDD_Doll-house?node-id=1-2).
- The "Doll Haus" design system was applied on a branch called `apply-figma-design-system`: light UI, Figtree font, pill buttons (Primary dark, Secondary white, Highlight pink for "Generate"), 12px input corners, danger pink `#e31c59`, light-pink selected rows, dark tooltips.
- Approach: one new file `design-system.css` plus one line in `index.html`, so shared files are barely touched.
- Before/after screenshots are in the project files under `design-system-preview/`.
- Bright chose a private clickable preview: [Doll Haus preview](https://claude.ai/artifact/AAgjR5rhArnxjm1ATD35Ka).
- Editable Figma screens were made from Bright's components: [Editor, Objects tab](https://www.figma.com/design/bAjAkVwzkHtirxNeHlWmCp/MDD_Doll-house?node-id=40000290-1613), [Editor, World tab](https://www.figma.com/design/bAjAkVwzkHtirxNeHlWmCp/MDD_Doll-house?node-id=40000299-2136), [Setup "Which tool"](https://www.figma.com/design/bAjAkVwzkHtirxNeHlWmCp/MDD_Doll-house?node-id=40000301-2215).
- Latest `main` was merged in. New teammate features that came with it: a "Which tool are you most familiar with?" setup step (Blender, SketchUp, Figma shortcut presets), a Visual style dropdown, a step-by-step prompt wizard, shift-click range select, better tutorial spotlights.

### 27 Nov: Bright's new UI design

- Bright designed a new UI ([Figma node 40000316-6559](https://www.figma.com/design/bAjAkVwzkHtirxNeHlWmCp/MDD_Doll-house?node-id=40000316-6559)). It was built in light and dark themes. Screenshots are in `new-ui-preview/` (and `rev2/`, `rev3/`).
- Decisions from Bright's Figma notes:
  - 3D view colours follow the theme on screen (light `#E2E8EB` / `#CBD1D3`, dark `#252525` / `#616365`). Exported images keep their neutral grey look.
  - Clicking the project name renames it; the ☰ icon opens the menu. The name card stops at 560px.
  - Theme row reads "Theme: Light" (switch off) or "Theme: Dark" (switch on).
  - Skin: colour dots only, and the last rainbow dot opens a colour picker. A picked colour goes into the prompt as a hex code, e.g. "#a67f63 skin". No transparency slider, since see-through skin makes no sense (the bottom bar controls saturation instead).
  - Transform arrow points down when closed, up when open. "Object type" row hidden.
  - Sentence case everywhere ("Export prompt", "Light direction").
- Fixes from the updated specs ([production capture](https://www.figma.com/design/bAjAkVwzkHtirxNeHlWmCp/MDD_Doll-house?node-id=40000328-9423) vs specs):
  - Scene list icons black or white only; hidden objects show a crossed-out eye; missing details show a red outlined "!".
  - "Additional details" is now one text box instead of the "+ Add your own detail" button.
  - Camera view: bigger "← Back to editor", background follows the theme, Orbit / Pan / Zoom keys in outlined pills.
  - Shot camera panel: "Reset camera" next to the title, "35 mm" beside the slider. The "Camera view" button is hidden; you click the camera preview instead.
  - Touches shared files lightly: `index.html`, `js/rendering.js`, `js/relations.js`, `js/details.js`, `js/natural.js`.
- All 36 app icons were added to Figma as 24px components on an [App icons page](https://www.figma.com/design/bAjAkVwzkHtirxNeHlWmCp/MDD_Doll-house?node-id=40000330-3).

### 27 Nov: Pushing to GitHub (still open)

- Claude can't push, because the Claude GitHub app isn't installed on Jorick's repo. Fix: Jorick opens https://github.com/apps/claude/installations/select_target and allows `visual-prompt-generator`.
- Workaround: push from Bright's own Mac with git. The work was packed into `repo-bundles/apply-figma-design-system.bundle` in the project files. Steps:

  ```
  cd visual-prompt-generator
  git fetch "<path to the downloaded .bundle>" apply-figma-design-system:apply-figma-design-system
  git push -u origin apply-figma-design-system
  ```

  Tip: type `git fetch `, then drag the bundle file from Finder into Terminal to paste its path.
- The first attempt failed because the bundle wasn't in Downloads. This hasn't been confirmed as fixed. Note: that bundle has only the work up to 27 Nov afternoon; the welcome modal and later changes need a new bundle.

### 27–28 Nov: Welcome modal, copy and slogan

- Welcome modal copy drafted: title "Welcome to Doll Haus", project name field, four steps (Set the scene, Frame the shot, Describe it, Generate).
- CTA: recommended "Start building". Final design uses **"Let's build"**.
- Bright's [new modal design](https://www.figma.com/design/bAjAkVwzkHtirxNeHlWmCp/MDD_Doll-house?node-id=40000341-16449) replaced the old two-step modal: one step, name defaults to "Untitled-1", Blender picked by default, then the tour starts. Later adjusted to two columns: a pink carousel on the left (5 empty slides, auto-advance every 5 s) and the bird, title, name field, tool cards and button on the right. Screenshots in `new-ui-preview/welcome/`.
- An editable spacing playground: [Doll Haus Welcome Modal](https://claude.ai/artifact/FxPVLfK5t3LbFw6gbUvLTe).
- Colour picker updated to Bright's rainbow icon and [picker design](https://www.figma.com/design/bAjAkVwzkHtirxNeHlWmCp/MDD_Doll-house?node-id=40000324-8192). Further preview comments on 28 Nov: back-button size, icon size consistency.
- Slogan ideas; pick: **"Pose it. Frame it. Generate it."** Runner-up: "Stop describing. Start directing."

### 29 Nov: Presentation board

The final board text is at the top of this file.

### 30 Nov: Moving into MDD_BHD

- Bright asked for a new cloud environment called MDD_BHD and for the work to live in `~/Desktop/MDD_BHD` on their Mac, with a `CLAUDE.md`, a plan and this history file.

## Open items

- Carousel content for the welcome modal (5 pictures or descriptions).
- The bird picture is a PNG capture; an SVG export from Figma would be sharper.
- Saturation vs transparency bar in the colour picker: confirm.
- Push the design branch (new bundle needed for the latest work), open a PR, and have a teammate try it.
- Jorick to install the Claude GitHub app, so Claude can push directly.
