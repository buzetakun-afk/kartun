# Personal 2D Cartoon Puppet Studio

A desktop-first, fully local 2D cartoon puppet studio where you upload transparent PNG characters, slice and pin their body parts into reusable skeletal rigs, puppeteer them directly with mouse and keyboard in real time, and record or edit keyframed performances in the browser with no backend, login, or AI generation.

## User Review & Critical Decisions

> [!IMPORTANT]
> The four choices below are confirmed from your answers and govern the entire design. All other requirements from your original brief—including every required panel, joint, expression, movement preset, and engineering rule—are preserved in full.

- **Confirmed Decision — First-Run Stage**: Opens immediately with one genuinely articulated starter cartoon puppet ready on stage alongside a clear PNG import flow, so you can test draggable joints, expressions, and movement presets right away while knowing exactly how a separated rig behaves compared to a newly uploaded flattened PNG.
- **Confirmed Decision — PNG Preparation Workflow**: Uploaded flattened PNGs enter a dedicated Preparation Workspace where editable region slicing boxes carve the single image into cutout texture sprites attached to draggable joint pins and parent-child bones. Flattened PNGs are explicitly marked as **Unrigged Flat PNG** until you slice and apply their parts—the studio never pretends a flat image is already separated.
- **Confirmed Decision — Recording & Timeline**: The bottom timeline supports both **live mouse puppeteering capture** (recording joint rotations, root position, expressions, and movement triggers as you drag in real time) and **manual keyframe editing** (add, select, scrub, drag along time, adjust easing, or delete keyframes).
- **Confirmed Decision — Persistence & Backups**: All characters, rigs, projects, and recorded tracks persist automatically in local **IndexedDB**, paired with **JSON project export and import** for portable file backups.

## 1. Overview & Core Concept

- **What It Does**: Personal 2D Cartoon Puppet Studio turns your browser into a responsive digital tabletop puppet theater. You organize characters in a local library, prepare uploaded PNGs into multi-part cutout rigs using visual slicing boxes and joint pins, drag visible joint handles directly on a PixiJS 2D stage, trigger facial expressions and looping procedural movement cycles, and capture performances into an editable timeline.
- **Target Audience / Persona**: An individual animator or hobbyist working on a desktop monitor who wants hands-on manual puppet control—not frame-by-frame drawing and not automated video generation.
- **Key Value**: Fast, private, zero-latency tactile puppeteering with full ownership of project files and character rigs stored strictly on your own computer.

## 2. User Experience & Visual Design

### Key User Flows

1. **Immediate Exploration (First Run)**: Launch into the full-viewport dark studio with the articulated starter puppet centered on the checkerboard/grid stage. Select the puppet, drag its head, torso, shoulder, elbow, wrist, hip, knee, or foot handles directly on the canvas, click expressions (`Happy`, `Smile`, `Angry`, `Sad`, `Surprised`, `Blink`, `Talking`), or run movements (`Walk`, `Run`, `Jump`, `Wave`, `Idle`, `Dance`, `Stop`).
2. **Importing & Preparing a Transparent PNG**: Click **Import** in the top toolbar (or inside the Character Library) to upload a transparent PNG. It appears on stage labeled clearly as a **Flat PNG** (still fully movable, scalable, and rotatable as a whole). Click **Prepare Rig** to enter the Preparation Workspace:
   - Use **Auto-Suggest Regions** (a deterministic local alpha-bounding-box heuristic, labeled as editable starting guides) or draw/adjust region slicing boxes for `Head`, `Body / Torso`, `Left Arm`, `Left Forearm`, `Left Hand`, `Right Arm`, `Right Forearm`, `Right Hand`, `Left Leg`, `Left Shin`, `Left Foot`, `Right Leg`, `Right Shin`, and `Right Foot`.
   - Drag each part's **joint pin** (pivot point) to its anatomical hinge, toggle part visibility, reorder z-layering, or adjust parent-bone attachment.
   - Click **Apply Rig** to slice the PNG on an offscreen canvas into real texture regions bound to the hierarchical skeleton, returning to the live stage where every sliced limb pivots independently.
   - Optional **Face Rig Overlay** toggle attaches clean vector cartoon eyes/brows/mouth anchored to the `Head` bone for prepared PNGs that do not have separate face layer sprites—so expression buttons always work visibly on custom characters.
3. **Live Puppeteering & Recording**: Toggle **Record** in the bottom timeline and press **Play**. As you drag joints or character position with the mouse, switch expressions, or trigger movements, the studio samples your motion into simplified keyframes on the timeline. Stop recording to scrub, select, drag, or delete individual keyframes, or add pose keyframes manually at any timestamp.
4. **Saving, Undo/Redo & Backups**: Changes push onto an in-memory Undo/Redo stack (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`). **Save** writes the active project and character library into IndexedDB (with subtle saved timestamp feedback). **Export JSON** downloads a portable self-contained project file (including embedded PNG data URLs, rig slices, bone hierarchy, and keyframes); **Import JSON** restores it cleanly.

### Desktop Studio Layout

```
┌────────────────────────────────────────────────────────────────────────────┐
│ Personal 2D Puppet Studio   [Import] [Save] [Undo] [Redo]  [Play][Pause][Stop] [Export/Import JSON] │
├──────────────────┬──────────────────────────────────────┬──────────────────┤
│ Character        │                                      │ Controls &       │
│ Library          │       Interactive PixiJS Stage       │ Expressions      │
│                  │                                      │                  │
│ • Starter Puppet │     Draggable puppet & bones         │ Stage / Rig tabs │
│ • Uploaded PNGs  │     Joint handles & selection box    │ Transform        │
│ • Prepare Rig    │     Mode: Stage ↔ Prepare Rig        │ Joint sliders    │
│ • Stage Props    │                                      │ Expressions (7)  │
│   (Grid/Bones/   │                                      │ Movements (7)    │
│    Zoom/Reset)   │                                      │                  │
├──────────────────┴──────────────────────────────────────┴──────────────────┤
│ Timeline & Recording                                                       │
│ [Rec] [Add Keyframe] [Delete] [Loop]  00:00.00 / 00:08.00   FPS: 60  Snap │
│ ── Playhead ────────────────────────────────────────────────────────────── │
│  Root / Pose    ◆       ◆          ◆               ◆                       │
│  Head           ◆     ◆   ◆        ◆                                       │
│  Arms / Hands   ◆   ◆   ◆   ◆    ◆   ◆                                     │
│  Legs / Feet    ◆     ◆     ◆      ◆     ◆                                 │
│  Expressions    ◆                  ◆ (Happy)                               │
└────────────────────────────────────────────────────────────────────────────┘
```

### Visual Identity & Theme

- **Aesthetic Direction**: Calm, precision-crafted dark desktop animation workstation inspired by modern vector rigging suites and studio editing consoles—clean hairline panels, generous breathing room around the central stage, and zero visual gimmicks or decorative clutter.
- **Color Palette & Mood** (60-30-10 discipline, cool-neutral dark graphite):
  - **60% Neutral Canvas**: Deep charcoal studio stage backdrop (`#121418`) with subtle optional alpha-checkerboard and drafting crosshair grid so transparent PNG edges stand out crisply.
  - **30% Structural Surfaces**: Slate instrument panels (`#181B21` sidebars and timeline, `#1F242C` toolbar/controls), `1px solid #2A303B` hairline dividers, primary text (`#E6E9EF`), muted labels (`#8D96A5`).
  - **10% Focused Accents**: Crisp warm amber (`#E5A035`) for active tool/selected bone handles, studio sky-blue (`#4A90D9`) for keyframes and selection bounds, and signal crimson (`#D94B4B`) reserved strictly for the live **Record** state and destructive delete actions.
  - No neon glows, no pill badge clutter, no decorative pulsing dots, and no thick colored left borders. Every status indicator pairs color with clear text or icons.
- **Typography & Hierarchy**:
  - *UI & Headings*: `Plus Jakarta Sans` (weights 400, 600) for crisp dark-mode legibility with slight optical tracking (`+0.01em` on light-on-dark labels).
  - *Body & Controls*: `DM Sans` for compact 12px–13px inspector labels, buttons, and library lists.
  - *Numerals & Timeline*: `JetBrains Mono` with `tabular-nums` strictly for timestamps, frame counters, degree readouts, coordinates, and zoom percentages so scrubbing never causes horizontal jitter.
- **Component Styling & Layout**:
  - Flat single-elevation surfaces divided by `1px` borders—no cards nested inside cards.
  - Single-line `whitespace-nowrap shrink-0` toolbar buttons with crisp Lucide icons and tooltips displaying keyboard shortcuts.
  - Unboxed quiet metadata separated by middle dots (`·`) inside the Character Library (e.g., `Articulated Rig · 14 bones` or `Flat PNG · Unrigged`).
  - Consistent 6px/8px radius scale across controls, inputs, and buttons.
- **Interactive Feedback & Motion**:
  - Routine UI transitions stay crisp at 120–160ms with ease-out settling.
  - On the PixiJS stage, joint hover highlights smoothly widen the handle ring and cursor feedback distinguishes drag-root, rotate-joint, slice-corner, and pan/zoom interactions.
  - Clear empty, validation-error (e.g., non-PNG upload or oversized file), and autosave/backup toast confirmations—never blocking alerts.

## 3. Key Product Decisions & Trade-Offs

- **Real Cutout Articulation vs. Faked Warping**:
  - *Chosen Approach*: Slice uploaded flat PNGs into real offscreen-canvas texture crops per body-part bounding box, each attached to its own hierarchical PixiJS bone pivot, while keeping the raw flat PNG clearly labeled until rigged.
  - *Why*: Satisfies the core rule to never pretend a flattened PNG is already separated into movable limbs, while giving you immediate, genuine joint rotation with manual correction tools.
  - *Alternatives Considered*: Full mesh skinning with Delaunay triangulation (too fragile for arbitrary cartoon silhouettes in a first build) or keeping uploaded PNGs permanently rigid (fails the puppeteering goal).
- **Reusable Skeletal Hierarchy & Procedural Pose Blending**:
  - *Chosen Approach*: A pure-TypeScript bone/pose system storing rest transforms, local rotations, parent references, and joint angle limits, blended smoothly via exponential damping inside the PixiJS ticker. Procedural movements (`Walk`, `Run`, `Jump`, `Wave`, `Idle`, `Dance`) generate target joint offsets that layer cleanly with manual mouse overrides and timeline playback.
  - *Why*: Decouples character artwork from animation data so any rigged character can reuse the same movement presets and expressions.
- **Live Capture + Editable Keyframes**:
  - *Chosen Approach*: During live recording, the engine captures changes into grouped timeline tracks (`Root & Body`, `Head`, `Arms & Hands`, `Legs & Feet`, `Expressions`) with smart sampling and threshold thinning so keyframes stay human-editable rather than creating unusable walls of dots.
  - *Why*: Gives you tactile live performance recording *and* clean post-capture polish inside the same timeline.
- **Local-First Persistence (IndexedDB + JSON)**:
  - *Chosen Approach*: Store structured project documents, rigs, timelines, and PNG assets locally in IndexedDB, with full JSON export/import serialization.
  - *Why*: Zero backend dependencies, private local workflow, fast load/save with large transparent PNGs (exceeding `localStorage` limits), and reliable manual backups.
- **Direct Manipulation Inside PixiJS**:
  - *Chosen Approach*: Handle all stage rendering, hit-testing, character dragging, visible bone overlays, draggable joint handles, slice boxes, and zoom/pan directly inside a dedicated PixiJS controller isolated from React state re-renders, pushing throttled snapshots to React UI controls.
  - *Why*: Guarantees smooth 60fps real-time mouse interaction without React reconciliation lag.

## 4. Technical Architecture & Data Strategy

### Architecture & Component Diagram

```
┌────────────────────────────────────────────────────────────────────────────┐
│                           React Studio Shell                               │
│  ┌──────────────┐  ┌───────────────┐  ┌───────────────┐  ┌──────────────┐ │
│  │ Top Toolbar  │  │ Character     │  │ Controls &    │  │ Timeline &   │ │
│  │ Import/Save  │  │ Library       │  │ Expressions / │  │ Recording    │ │
│  │ Undo/Redo    │  │ (Left Panel)  │  │ Movements     │  │ (Bottom)     │ │
│  │ Play/Export  │  │               │  │ (Right Panel) │  │              │ │
│  └──────┬───────┘  └───────┬───────┘  └───────┬───────┘  └──────┬───────┘ │
│         └──────────────────┴─────────┬────────┴─────────────────┘         │
│                                      ▼                                     │
│                     Studio State & Undo/Redo Controller                    │
│          (Projects · Active Character · Mode · Selection · History)        │
└───────────────────┬────────────────────────────────────┬───────────────────┘
                    │                                    │
                    ▼                                    ▼
┌────────────────────────────────────┐  ┌────────────────────────────────────┐
│      Core Puppet Engine (TS)       │  │   Local Persistence Layer (TS)     │
│  ┌──────────────────────────────┐  │  │  ┌──────────────────────────────┐  │
│  │ Skeleton & Bone Solver       │  │  │  │ IndexedDB Repository         │  │
│  │ (FK hierarchy, joint limits, │  │  │  │ (characters, rigs, projects, │  │
│  │  smooth lerp interpolation)  │  │  │  │  active scene metadata)      │  │
│  ├──────────────────────────────┤  │  │  └──────────────────────────────┘  │
│  │ Procedural Animation & Faces │  │  │  ┌──────────────────────────────┐  │
│  │ (Walk/Run/Jump/Wave/Idle/    │  │  │  │ JSON Backup Serializer       │  │
│  │  Dance + 7 expression rigs)  │  │  │  │ (schema version, validation, │  │
│  ├──────────────────────────────┤  │  │  │  import/export download)     │  │
│  │ Timeline & Recording Engine  │  │  │  └──────────────────────────────┘  │
│  │ (Keyframe interp, track      │  │  │                                    │
│  │  thinning, playhead scrub)   │  │  └────────────────────────────────────┘
│  ├──────────────────────────────┤  │
│  │ PNG Slicer & Heuristic       │  │
│  │ Region Detector              │  │
│  │ (alpha bounds, cutout crops, │  │
│  │  extensible auto-rig hook)   │  │
│  └──────────────┬───────────────┘  │
│                 ▼                  │
│  ┌──────────────────────────────┐  │
│  │ PixiJS 2D Stage Renderer     │  │
│  │ • Animation Stage Mode       │  │
│  │ • Rig Preparation Mode       │  │
│  │ • Drag handles, bones, grid  │  │
│  │ • requestAnimationFrame tick │  │
│  └──────────────────────────────┘  │
└────────────────────────────────────┘
```

### Data Model & State

- **Character Asset**: `id`, `name`, `sourceType` (`starter-vector-rig` | `flat-png` | `cutout-rig`), `sourceImageDataUrl`, `naturalWidth`, `naturalHeight`, `rigStatusLabel`, `createdAt`, `updatedAt`.
- **Skeleton / Rig Definition**: Reusable list of bones (`root`, `body`, `head`, `leftUpperArm`, `leftForearm`, `leftHand`, `rightUpperArm`, `rightForearm`, `rightHand`, `leftThigh`, `leftShin`, `leftFoot`, `rightThigh`, `rightShin`, `rightFoot`), each storing `parentId`, rest offset `(x, y)`, rest rotation, angle limits, z-order, visibility, and optional PNG slice rectangle (`x, y, width, height`) + normalized pivot pin (`px, py`). Also includes `faceOverlay` config so custom PNG rigs can optionally attach animated expression features to the `head` bone.
- **Scene Instance**: Active character reference, root stage position `(x, y)`, uniform scale, base rotation, current pose map (bone ID → local rotation/offset), target pose map (for smooth interpolation), active expression, active movement preset + speed multiplier.
- **Timeline Clip**: `duration` (default 8s, configurable), `fps` (default 60), `loop`, and ordered `tracks` containing keyframes `{ id, time, value, easing }` across root transform, bones, expressions, and movement states.
- **History Stack**: Immutable snapshots for undo/redo covering transform changes, manual joint drags (committed on pointer release), rig slice/pin edits, and timeline keyframe edits.

### Interactive Component & State Mapping

- **Top Toolbar**: Triggers real handlers for PNG file picker (**Import**), IndexedDB write (**Save**), history navigation (**Undo** / **Redo** with disabled states when empty), playback transport (**Play** / **Pause** / **Stop**), and **Export JSON** / **Import JSON** backup menu.
- **Character Library (Left Sidebar)**: Lists the articulated starter puppet and all imported/rigged characters with unboxed status metadata (`Articulated · 15 bones`, `Cutout Rig`, or `Flat PNG · Unrigged`). Supports clicking to load onto stage, duplicating, renaming, deleting with inline confirmation, toggling **Prepare Rig**, and quick stage display options (show bones, show alpha grid, reset camera, zoom controls).
- **Interactive Stage & Prepare Rig Workspace (Center)**:
  - *Stage Mode*: PixiJS viewport supporting mouse wheel zoom, spacebar/middle-drag pan, selecting and dragging the character body, and grabbing visible circular joint handles (plus drag-rotation arcs) for head, torso, arms, elbows, wrists, legs, knees, and feet. Keyboard shortcuts control playback, reset pose, nudge, and undo/redo.
  - *Prepare Rig Mode*: Shows the uploaded transparent PNG full-frame with interactive draggable/resizable slice rectangles per body part and draggable joint pivot pins inside each box. Clicking **Auto-Suggest Regions** runs a transparent local alpha-bounding-box detector that calculates character height/width from non-transparent pixels and positions editable starter boxes for limbs, torso, and head. Clicking **Apply Rig** slices the image into real offscreen-canvas sprites and swaps the stage character into live articulated mode.
- **Controls & Expressions (Right Sidebar)**:
  - *Transform*: Numeric inputs and sliders for Position X/Y, Scale, Rotation, and Reset Transform.
  - *Joint Controls*: Sliders and degree readouts (`tabular-nums`) for Head, Body/Torso, Left/Right Shoulder, Left/Right Elbow, Left/Right Wrist, Left/Right Hip, Left/Right Knee, and Left/Right Foot, synced bidirectionally with stage handle drags, plus Reset Pose.
  - *Expressions*: 7 active buttons (`Happy`, `Smile`, `Angry`, `Sad`, `Surprised`, `Blink`, `Talking`) with clear active state and optional face-overlay toggle for PNG rigs.
  - *Movements*: 7 active buttons (`Walk`, `Run`, `Jump`, `Wave`, `Idle`, `Dance`, `Stop`) plus speed slider that smoothly blends procedural motion on the bone solver.
- **Timeline & Recording Panel (Bottom)**:
  - Live **Record** toggle (armed crimson state) that samples real mouse drags, expression clicks, and movement changes into thinned editable keyframes while playing.
  - Manual **Add Keyframe**, **Delete Selected**, **Clear Track**, **Loop**, **Duration** selector, and **Easing** picker (`Linear`, `Ease In-Out`, `Smooth`) for any selected keyframe.
  - Interactive ruler scrub bar with draggable playhead and horizontally draggable keyframe diamonds across grouped tracks.

### Key Dependencies & Engine Setup

- Add **PixiJS** (`pixi.js` v8) for high-performance local 2D WebGL/Canvas rendering of sprites, cutout textures, starter puppet vector geometry, joint gizmos, and slice overlays.
- Keep `express` untouched / unused for core app functionality—everything runs 100% locally in the browser with no API calls, no auth, and no server persistence required.
