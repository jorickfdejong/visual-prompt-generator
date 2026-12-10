# Onboarding plan (full version)

Replaces the gated 5-step tour (`js/tutorial.js`, `js/tutorial-lock.js`, `js/tutorial-gesture.js`, `js/tutorial-finish.js`, `tutorial.css`).

**Goal:** a new user gets to their first prompt fast. Every other feature is explained at the moment they need it, or can be looked up. Nothing is locked.

**Why:** upfront tutorials did not improve task success in NN/g's tutorial study, and made tasks feel harder. Help that shows up in context gets read; help that interrupts gets skipped (NN/g, "paradox of the active user"). Every extra hint makes the useful ones less likely to be read, so keep the number of hints small.

---

## 0. What the app already has (the plan builds on this)

The first plan missed or misread some of these:

| Already there | What it means for the plan |
|---|---|
| **Welcome window** (project name + "which tool do you know?" → Blender / Figma / SketchUp shortcuts) | Hints start only after it closes. Hints must show the shortcuts of the chosen tool. |
| **Shortcut presets** (`js/shortcut-presets.js`): Move-and-rotate is **one** tool: `M` by default, `G`/`R` in Blender, `V` in Figma. Scale: `S`, or `K` in Figma | There is no separate "turn" shortcut by default. Hints and tooltips must read keys from `shortcutKeys()`, never write them by hand. |
| **Navigation:** left-drag on empty space already orbits, right-drag pans, wheel zooms, `1`–`5` switch views. Trackpad is detected (`js/mouse-detect.js`) and has its own gestures | Left-dragging the background is **not** a sign the user is stuck. It already works. Trackpad support exists; it needs testing, not building. |
| **Tooltips** on toolbar buttons (`js/tooltips.js`), which already follow the shortcut preset | Reuse this style for the gizmo tooltips. |
| **? panel** (`renderHelp` in `js/selection.js`): all controls, shortcut preset picker, "Start the tutorial" | The checklist and "Show tips again" go here. |
| **Required fields** already have `*` and `aria-required="true"` (object fields) | Only check the world fields and add the one-time "* required" line. |
| **Generate prompt** is already clickable with missing fields: it marks unfinished dolls in the view and the list (`js/doll-check.js`, `js/env-check.js`) | The open question "keep Generate clickable?" is mostly answered. Only the wording of the message is left. |
| **Shot camera:** preview top right, **Camera view** button, focal length, aspect ratio, lock, reset | The camera **does** affect the prompt: "front" means facing the shot camera, and shot size, angle and lens are written into it. The "Still open" camera question is answered: yes. |
| **Camera-view hint** (`#camHint`) already lists orbit, pan and zoom | Don't add a second one. |

---

## 1. Every feature, and how it is taught

Each feature gets **one** way of being taught:
- **Path:** a hint in the chain to the first prompt (section 3)
- **Hint:** a one-time hint the first time the user meets it (section 4)
- **Tooltip:** shown on hover
- **Checklist:** listed in the ? panel only (section 6)
- **None:** explains itself

| Area | Feature | Taught by |
|---|---|---|
| **Start** | Welcome window, project name, tool choice | None (it is already a guided window) |
| **View** | Orbit, pan, zoom | Hint (once, after the first orbit) + Checklist |
| | View buttons Front/Left/Right/Back/Top, `1`–`5` | Tooltip + Checklist |
| | Trackpad gestures | Same hints, trackpad version |
| **Adding** | Add menu (`A`), any object | Empty-state hint (section 2) |
| | Toys, shapes, picture card (upload, background removal) | None (visible in the add menu) + Checklist |
| | Naming right after placing | None (the name field shows itself) |
| **Changing objects** | Move and rotate gizmo (arrows, ring) | Tooltip on each handle (section 5) |
| | Slide by dragging the body | Tooltip on hover over a selected doll: "Drag to move" |
| | Scale tool (`S`) and handles | Tooltip on the button and the handles |
| | Arrow keys, duplicate (`Ctrl+D`), delete, copy/paste, undo/redo | Checklist |
| | Multi-select (Shift+click, Shift+drag box), Mixed values | Checklist |
| | Hide, lock, rename in the object list | Tooltip on the icons |
| | Group / ungroup (`Ctrl+G`) | Checklist |
| | Show or hide names (`N`) | Checklist |
| **Posing** | **Change posture** button / double-click / `Enter` | Hint (once, the first time a doll is selected *after* the first prompt) |
| | Edit mode: dots, rings, other dolls fade | Hint (once, on entering edit mode): "Drag a dot or body part to pose" |
| | Sit / Walk presets, own presets, Mirror, Reset, Done/`Esc` | None (labelled buttons) + Checklist |
| | Body tracking (webcam, timer, say "capture") | Hint (once, when first opened) explaining camera permission and the timer |
| **Details** | Object details (any kind), `*` required | Path + "* required" line (section 7) |
| | Own details ("+ Add your own detail") | Checklist |
| | Refusal-word warning | None (it already explains itself) |
| **World tab** | Visual style, world, temperature, lighting | Path |
| | Floor, walls, surface images, light direction, shadows | Hint (once, first time the World tab opens): one short line about what the tab is for |
| **Camera** | Shot camera preview, Camera view, framing | Hint (once, after the first prompt): "Want a different angle? Click the camera preview" |
| | Focal length, aspect ratio, lock, reset, screenshot | None (labelled) + Checklist |
| **Generate** | Generate prompt button | Path |
| | Export window: prompt, reference images, Download all 3 files | None (it is already a step-by-step window) |
| | Expert part: include checkboxes, tuples, overrides, notes | Tooltip on the expert toggle + Checklist |
| **File** | New, open, save, rename, autosave | Checklist |
| | Light/dark theme, shortcut preset | None |

That is **4 path hints + 7 one-time hints**. Don't add more without a reason from testing.

---

## 2. Empty-state hint

- [ ] When the scene has no visible objects of any kind (dolls, toys, shapes or pictures), show in the middle of the view: "Press **A** to add your first object" (the key follows the shortcut preset). Clicking it opens the add menu.
- [ ] It goes away as soon as any object exists, and comes back when the scene is empty again. This is not a "seen once" hint.
- [ ] Hidden in camera view, in edit mode and while a window is open.

## 3. Path to the first prompt (chained hints)

Each hint appears only when the step before it is done, and disappears when the user does the action. No "Got it" button.

1. [ ] First object placed and named (any kind: doll, toy, shape or picture) → hint next to that object's details: "Describe this object. The fields marked * go into your prompt."
2. [ ] That object's required details filled in → hint on the **World** tab: "Next, open World and describe where the scene takes place."
3. [ ] World required details filled in → hint on **Generate prompt**: "Ready. Generate your prompt and the reference images."
4. [ ] First prompt generated → the chain is finished. From here the later one-time hints may appear.

If the user does things in another order (for example the World tab first), skip the hints that are already done. The chain only uses state that the app already checks (`unfinished()`, `envComplete()`), with no "turned enough" thresholds.

## 4. One-time feature hints

A feature hint is a small speech bubble that pops up **once**, the first time the user reaches a feature that isn't obvious. It sits next to that feature, says in one sentence what it does, and goes away when the user uses the feature or clicks elsewhere. After that it never comes back, unless **Show tips again** is pressed in the ? panel.

The difference with section 3: those hints lead to the first prompt in a fixed order. Feature hints have no order; each one waits until the user gets to its feature.

| Hint | Shows when | Next to | Example text |
|---|---|---|---|
| [ ] **View** | Right after the user's first orbit | The view, near the pointer | "Right-drag to slide the view, scroll to zoom in and out." (trackpad version for trackpads) |
| [ ] **World tab** | The first time the World tab opens | Top of the World tab | "Everything here describes the whole image: the place, the light and the style." |
| [ ] **Change posture** | The first time a doll is selected after the first prompt | The Change posture button | "Want a different pose? Change posture lets you bend the arms and legs." |
| [ ] **Posing** | The first time edit mode opens | The doll | "Drag an orange dot or a body part to pose. Press Done or Esc when you're finished." |
| [ ] **Body tracking** | The first time body tracking is opened | Its panel | "Copy a pose with your webcam: stand in view, then wait for the timer or say \"capture\"." |
| [ ] **Camera** | Back in the scene after the first prompt | The camera preview | "Your prompt describes what this camera sees. Click it to change the angle." |

The Change posture and Camera hints wait until after the first prompt, so they don't get in the way of the section 3 hints.

## 5. Tooltips on the gizmo handles

- [ ] Hovering a handle of a selected object shows "Drag to move", "Drag to turn" or "Drag to scale".
- [ ] The key comes from `shortcutKeys()`, for example "Drag to turn (`M`)", or (`R`) in the Blender preset.
- [ ] Hovering the body of a selected doll: "Drag to move".

## 6. Getting started checklist (in the ? panel)

- [ ] Replace "Start the tutorial" with a short checklist, above the existing controls list:
  - Add an object · Fill in its details · Describe the world · Generate a prompt · Pose a doll · Frame the shot with the camera
- [ ] Items tick themselves off. If detection misses something it doesn't matter, because nothing depends on it.
- [ ] Below it, the existing full controls list stays as the reference (view, selecting, transform, objects, file).
- [ ] Add a **Show tips again** button that clears all "seen" hints.

## 7. Required fields

- [ ] Keep the `*`. Add "* required" once above the first required field (object details panel and World tab).
- [ ] Check that the World tab fields also have `aria-required="true"`. Object fields already do.
- [ ] Don't rely on colour alone for missing fields: the existing message must say in words what's missing.

## Rules for every hint

- Next to the thing it explains, not in a corner card.
- Lean but descriptive: one sentence that says what to do and, where it helps, why. New wording, not copied from the old tutorial. The example texts in this plan are a starting point.
- At most one hint at a time; path hints go first.
- Never on top of a window (welcome, export, add menu) or while the user is dragging.
- "Seen" is stored in `localStorage` (try/catch around every read and write). Seen hints never come back, except through **Show tips again**.
- Keys always come from `shortcutKeys()` / `navKeys()`.
- Works with keyboard and screen readers: hint text in an `aria-live="polite"` region, not focus-stealing.

---

## Decided

- **Required fields stay required.** No change to which fields have a `*`.
- **Wording** is lean but descriptive, and written fresh (see "Rules for every hint"). This includes the message when Generate is pressed with missing fields, for example: "Fill in the fields marked * for Doll 1 and the world first."
- **Not in this plan:** a context line, automatic camera framing.
- **Old users** are not treated differently: everybody gets the new hints. The old `vpg.tutorialDone` value can be ignored.

---

## Build order (one branch each, small enough to merge the same day)

Shared files (`js/main.js`, `js/selection.js`, `index.html`, `styles.css`) conflict most often: mention it in the group chat before editing them.

| # | Branch | What | Files |
|---|---|---|---|
| 1 | `hint-system` | A small hint helper: show a hint next to an element, one at a time, remember "seen", reset. Nothing uses it yet. | new `js/hints.js`, new `hints.css` |
| 2 | `remove-gated-tour` | Remove the tour, the lock, the blinking card and the confetti. "Start the tutorial" becomes "Show tips again". | delete `js/tutorial*.js`, `tutorial.css`; small edits in `js/main.js`, `js/selection.js`, `index.html`, `README.md` |
| 3 | `empty-scene-hint` | Section 2 | new `js/empty-hint.js`, one import in `js/main.js` |
| 4 | `first-prompt-hints` | Section 3 + "* required" (section 7) | new `js/first-prompt-hints.js`; small edit in `js/left-panel.js` |
| 5 | `gizmo-tooltips` | Section 5 | new `js/gizmo-tips.js` |
| 6 | `feature-hints` | Section 4 | new `js/feature-hints.js` |
| 7 | `help-checklist` | Section 6 | `js/selection.js` (`renderHelp`) or a new file it calls |

Branches 1 and 2 can happen at the same time; 3–7 need branch 1 merged first.

Each branch: test in the browser, open a pull request explaining how to try it, and have a teammate try it before merging.

---

## Test (after branches 1–4, again at the end)

- [ ] About 5 people thinking aloud, at least one on a laptop trackpad. Nobody helps them.
- [ ] Tasks:
  1. Make a prompt with two dolls facing each other, one larger.
  2. Look at a doll from behind and slightly to the side (needs orbit and pan).
  3. Put one doll in a sitting pose.
  4. Change the camera so the shot is from above.
- [ ] Write down: did they succeed, how long it took, where they got stuck, and which hints they read or ignored.
- [ ] If possible, compare with the old tour (it is still in git history).
