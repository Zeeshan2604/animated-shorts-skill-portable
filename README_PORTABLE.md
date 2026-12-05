# AnimatedShortsKit — Portable Bundle (No Projects, Uses System Node.js)

## Run the studio app on a new device
1. Install Node.js 20+ (24 LTS recommended) and unzip this folder anywhere.
2. In this folder: `npm install` (app packages, about 200 MB; not shipped in the zip because some are OS-specific).
3. Start: `npx tsx server.ts`, then open http://localhost:3000.
4. Settings (gear icon): pick an AI provider (Gemini, ChatGPT, Claude, OpenRouter, Ollama...), paste its key, Test, Save.
5. Rendering: open the Render step and click the install button for the studio engine (or run `npm install` inside `studio/`). For voice timing, put `whisper-cli` + a `ggml-*.bin` model in `tools/whisper/`, or use a Gemini / OpenAI / Groq key.

Self-contained kit for generating 9:16 3D/2D animated story shorts with Three.js, Remotion, Whisper, Python, and FFmpeg.

## Prerequisites
- **Node.js (20+ / 24 LTS)** installed on your system `PATH` (excluded from this bundle as requested).
- Everything else (`ffmpeg`, `ffprobe`, `python`, `whisper-cli` + models, Remotion/Three.js `node_modules` + Chrome Headless Shell, engine, templates, guides, and skills) is included.

## Folder Structure
- `studio/` — Remotion + Three.js rendering workspace
  - `src/engine/` — Core clock, camera/takes solver, character rigs (`chars` & `chars_full`), kits (`grocery`, `downtown`, `suburb`, `camp`), look/post shaders (`ink`, `premium`, `rc`), hard gate checkers (`gates.ts`), and tools (`timeline.py`, `sheet.py`, `align.py`, `sbs.py`, `stills.mjs`)
  - `src/videos/_template/` & `src/videos/01_example/` — Clean starter templates (no user projects included)
  - `public/fonts/` — `Anton-Regular.ttf`, `ArchivoBlack-Regular.ttf`
  - `node_modules/` — Pre-installed Remotion, Three.js, React, `tsx`, TypeScript, and Remotion Chrome binaries
- `tools/` — Portable binaries: `ffmpeg/`, `python/`, `whisper/` (`ggml-medium.en.bin` & `ggml-base.en.bin`)
- `scripts/` — General-purpose analysis & pipeline utilities (`light_stats.py`, `ricks_stats.py`, `gpu_probe.js`, `clean_words.py`, `grid_zoom.py`)
- `skills/` — AI production & look skills (`animated-shorts-kit`, `ricks-blur`, `ultimate-video-script`)
- `references/` & `library/` — Workflow, story formula, camera grammar, shape guide, lighting guides (`01_WORKFLOW.md`–`08_PREMIUM_LIGHT.md`), and character/environment libraries
- `render.bat`, `shell.bat` — Windows runner & environment shell

## Quick Start
1. Copy `studio/src/videos/_template` (or `01_example`) to `studio/src/videos/02_my_story`.
2. Generate `timeline.ts` from voiceover using `tools/whisper/whisper-cli.exe` + `studio/src/engine/tools/timeline.py`.
3. Run TypeScript check and hard gates from `studio/` (PowerShell):
   ```powershell
   $env:VIDEO = "02_my_story"
   $env:REMOTION_LOOK = "full"
   npx tsc --noEmit -p src/videos/02_my_story/tsconfig.json
   node node_modules\tsx\dist\cli.mjs --tsconfig src/videos/02_my_story/tsconfig.json src/engine/check/gates.ts
   ```
4. Render stills or video via `render.bat` or `node node_modules\@remotion\cli\remotion-cli.js ...`.
