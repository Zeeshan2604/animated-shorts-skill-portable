import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, GraduationCap, X } from 'lucide-react';

export type TutorialRailStep = 'script' | 'set' | 'lighting' | 'part' | 'render';

interface TutorialStepDef {
  title: string;
  body: string;
  tip: string;
  target?: string;
  railStep?: TutorialRailStep;
}

export const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    title: 'Welcome to AnimatedShorts Studio',
    body: 'Turn scripts into calibrated 9:16 3D animated shorts with expressive 2D cut-out characters, detailed PBR sets, and crisp Rick’s Clips lighting.',
    tip: 'Use Next / Back below or Skip anytime. You can replay this tour from the ? Help icon or Settings.',
    target: 'top-bar',
    railStep: 'script',
  },
  {
    title: 'Your 3D Stage & 9:16 Preview',
    body: 'The right canvas renders your live Three.js stage in real time. Scrub the timeline bar at the bottom or hit Play to preview character walk cycles, lip-sync, and camera moves.',
    tip: 'Toggle Captions on the stage bar to preview bold outlined word-pop subtitles directly over your shot.',
    target: 'stage-viewport',
    railStep: 'script',
  },
  {
    title: 'Shot Cam vs. Set Overview',
    body: 'Shot Cam locks to the exact 9:16 video camera frame. Switch to Set Overview to orbit freely around the alley, inspect props up close, and place characters cleanly.',
    tip: 'In Set Overview, drag with left-click to orbit, right-click to pan, and scroll to zoom.',
    target: 'view-mode-switch',
    railStep: 'set',
  },
  {
    title: 'Script Prompt & Story Beats',
    body: 'Write or paste your narration with bracketed markers like [alley_intro] or [window_close]. Each marker automatically creates a distinct camera beat and staging cue.',
    tip: 'Add an optional Mood & Look Prompt before clicking Generate Scene to steer the set atmosphere.',
    target: 'script-editor',
    railStep: 'script',
  },
  {
    title: 'Attaching Reference Files',
    body: 'Drop or browse any file—code snippets, reference screenshots, storyboards, notes, audio, or video—directly into the Script or Part Editor prompt bar.',
    tip: 'Images and code files are passed straight to the AI model as visual and structural context.',
    target: 'script-attachments',
    railStep: 'script',
  },
  {
    title: 'Voiceover Upload & Word Sync',
    body: 'Upload a .wav, .mp3, or .m4a narration. The studio evens out the volume and finds when each word is spoken, using local Whisper or a cloud AI (Gemini, OpenAI or Groq).',
    tip: 'Word timestamps drive automatic character mouth visemes, beat pacing, and caption highlights.',
    target: 'voiceover-upload',
    railStep: 'script',
  },
  {
    title: 'Selecting Objects in 3D',
    body: 'Click any character, prop, wall, or sign directly inside the 3D stage—or pick it from the Objects list—to highlight and inspect it individually.',
    tip: 'Every prop has its own independent material clone, so editing one object never affects other props.',
    target: 'objects-list',
    railStep: 'set',
  },
  {
    title: 'Moving, Rotating & Scaling (W/E/R + Snap)',
    body: 'Use Move, Rotate, and Scale gizmo handles (or numeric X/Y/Z inputs) to arrange your set. Turn on Snap to align cleanly to meters and degree increments.',
    tip: 'Releasing a gizmo drag never triggers accidental clicks or snaps objects to the wrong position.',
    target: 'gizmo-controls',
    railStep: 'set',
  },
  {
    title: 'Undo, Redo & Reset Safety',
    body: 'Every transform, material tweak, and lighting change is recorded in a 50-step Undo/Redo history. Press Ctrl+Z to undo, Ctrl+Y to redo, or Reset a single object anytime.',
    tip: 'Click Save Set when happy with your layout to persist all overrides to the project.',
    target: 'history-controls',
    railStep: 'set',
  },
  {
    title: 'Per-Object Material & Surface Inspector',
    body: 'Expand Material & Surface to customize any prop or wall: change Surface Type (concrete, brass, glass, emissive), Base Color, Tint, Roughness, Metallic, Clearcoat, Bump, AO, Glow, and Opacity.',
    tip: 'Hover any slider label for a plain-English explanation of what it changes.',
    target: 'material-inspector',
    railStep: 'set',
  },
  {
    title: 'Custom Texture Maps & UV Tiling',
    body: 'Scale Texture Tile X/Y to resize bricks, concrete grain, or wood planks, or upload your own Diffuse, Normal, Roughness, and Height texture images per object.',
    tip: 'Custom maps are saved cleanly inside your project state and can be cleared per slot.',
    target: 'texture-maps',
    railStep: 'part',
  },
  {
    title: 'Sun, Shadows & Rick’s Clips Lighting Presets',
    body: 'Switch to Lighting to apply one-click calibrated presets (Bright Noon, Standard Day, Golden Sunset, Evening Dusk, Night) or fine-tune sun direction, soft shadow radius, lamps, and bloom.',
    tip: 'Presets keep Bloom Threshold >= 0.96 and Black Lift >= 0.05 so scenes stay crisp without orange glow hotspots.',
    target: 'lighting-panel',
    railStep: 'lighting',
  },
  {
    title: 'Character Acting & 15 Deep Expressions',
    body: 'Select any character in Part Editor to choose actions (talk, walk, point, gasp) and 15 nuanced facial expressions—from smirk and deadpan to worried, panicked, furious, and wink.',
    tip: 'Characters receive soft directional shadows across both face and torso, plus optional Blush, Sweat, and Anger Steam.',
    target: 'character-acting',
    railStep: 'part',
  },
  {
    title: 'Edit Selected Part with AI',
    body: 'Want a targeted tweak without rebuilding the whole set? Describe the change for just the selected character or prop—attach a reference image if helpful—and apply it in place.',
    tip: 'Existing transforms, lighting, and other objects remain untouched.',
    target: 'part-ai-prompt',
    railStep: 'part',
  },
  {
    title: 'Settings, Light Meter & Full HD Render',
    body: 'Open Settings (gear icon) to pick any AI (Gemini, ChatGPT, Claude, OpenRouter, Ollama and more) and paste its key, check voice timing, or change snap steps. Then export the 1080×1920 video in Render.',
    tip: 'You are ready to direct! Click Finish to start creating.',
    target: 'settings-btn',
    railStep: 'render',
  },
];

interface OnboardingTutorialProps {
  open: boolean;
  stepIndex: number;
  onChangeStep: (idx: number) => void;
  onSyncRailStep: (rail: TutorialRailStep) => void;
  onFinish: () => void;
  onSkip: () => void;
}

export const OnboardingTutorial: React.FC<OnboardingTutorialProps> = ({
  open,
  stepIndex,
  onChangeStep,
  onSyncRailStep,
  onFinish,
  onSkip,
}) => {
  const [spotRect, setSpotRect] = useState<DOMRect | null>(null);
  const clampedIdx = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, stepIndex));
  const step = TUTORIAL_STEPS[clampedIdx];
  const isFirst = clampedIdx === 0;
  const isLast = clampedIdx === TUTORIAL_STEPS.length - 1;

  useEffect(() => {
    if (!open || !step.railStep) return;
    onSyncRailStep(step.railStep);
  }, [open, clampedIdx, step.railStep, onSyncRailStep]);

  useEffect(() => {
    if (!open) {
      setSpotRect(null);
      return;
    }
    const measure = () => {
      if (!step.target) {
        setSpotRect(null);
        return;
      }
      const el = document.querySelector<HTMLElement>(
        `[data-tutorial-target="${step.target}"]`,
      );
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 4 && rect.height > 4) {
          setSpotRect(rect);
          return;
        }
      }
      setSpotRect(null);
    };
    const t = window.setTimeout(measure, 60);
    window.addEventListener('resize', measure);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', measure);
    };
  }, [open, clampedIdx, step.target]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Getting Started Tutorial"
      data-testid="onboarding-tutorial"
      className="pointer-events-none fixed inset-0 z-40"
    >
      {/* Subtle Spotlight Ring around Target */}
      {spotRect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-lg border-2 border-amber-400/90 shadow-[0_0_0_4px_rgba(245,158,11,0.18)] transition-all duration-200"
          style={{
            left: Math.max(4, spotRect.left - 4),
            top: Math.max(4, spotRect.top - 4),
            width: spotRect.width + 8,
            height: spotRect.height + 8,
          }}
        />
      )}

      {/* Compact Floating Popover Card (Bottom-Right over stage, never blocking nav) */}
      <div className="pointer-events-auto fixed right-5 bottom-5 w-[380px] max-w-[calc(100vw-2.5rem)] overflow-hidden rounded-lg border border-amber-500/50 bg-[#131924] text-slate-100 shadow-2xl">
        {/* Progress Bar */}
        <div className="h-1 w-full bg-[#0B0F17]">
          <div
            className="h-full bg-amber-500 transition-all duration-200"
            style={{
              width: `${((clampedIdx + 1) / TUTORIAL_STEPS.length) * 100}%`,
            }}
          />
        </div>

        <div className="space-y-3 p-4">
          {/* Header Row */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 shrink-0 text-amber-400" />
              <span
                data-testid="tutorial-step-counter"
                className="font-mono text-[11px] font-semibold text-amber-300 tabular-nums"
              >
                {clampedIdx + 1} / {TUTORIAL_STEPS.length}
              </span>
            </div>
            <button
              type="button"
              onClick={onSkip}
              aria-label="Close tutorial"
              className="rounded p-0.5 text-slate-400 hover:bg-[#1E2736] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Step Copy */}
          <div className="space-y-1.5">
            <h3
              data-testid="tutorial-step-title"
              className="text-sm font-semibold text-white"
            >
              {step.title}
            </h3>
            <p className="text-xs leading-relaxed text-slate-300">
              {step.body}
            </p>
            <p className="rounded border border-[#232D3F] bg-[#0B0F17] px-2.5 py-1.5 text-[11px] leading-relaxed text-slate-400">
              {step.tip}
            </p>
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-between border-t border-[#1E2736] pt-3">
            <button
              type="button"
              onClick={onSkip}
              data-testid="tutorial-skip-btn"
              className="text-xs font-medium text-slate-400 hover:text-white"
            >
              Skip
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isFirst}
                onClick={() => onChangeStep(clampedIdx - 1)}
                data-testid="tutorial-back-btn"
                className="flex items-center gap-1 rounded-md border border-[#232D3F] bg-[#0B0F17] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>

              {isLast ? (
                <button
                  type="button"
                  onClick={onFinish}
                  data-testid="tutorial-finish-btn"
                  className="flex items-center gap-1 rounded-md bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  <span>Finish</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onChangeStep(clampedIdx + 1)}
                  data-testid="tutorial-next-btn"
                  className="flex items-center gap-1 rounded-md bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
