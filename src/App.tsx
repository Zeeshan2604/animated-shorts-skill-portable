import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HelpCircle, Plus, Settings, X } from 'lucide-react';
import { studioApi, type ServerSettingsStatusDto } from './api/studioApi';
import { getAiProvider } from './utils/aiProviders';
import { LightingPanel } from './components/LightingPanel';
import { NewProjectModal } from './components/NewProjectModal';
import {
  OnboardingTutorial,
  type TutorialRailStep,
} from './components/OnboardingTutorial';
import { PartEditorPanel } from './components/PartEditorPanel';
import { RenderVideoPanel } from './components/RenderVideoPanel';
import { ScriptGeneratePanel } from './components/ScriptGeneratePanel';
import { SetObjectsPanel } from './components/SetObjectsPanel';
import { SettingsModal } from './components/SettingsModal';
import {
  StageViewport,
  type GizmoMode,
  type ViewportViewMode,
} from './components/StageViewport';
import type {
  AttachedFileRef,
  EditableObjectInfo,
  LightTier,
  ProjectDetail,
  ProjectSummary,
  RenderJob,
  SceneEdits,
  SceneLightingConfig,
  SceneObjectOverride,
  SceneTransform,
  ShotCameraOverride,
  StudioSettings,
  ToolchainInfo,
} from './types/studio';
import {
  createLightingConfig,
  defaultPresetForTod,
} from './three/lightingPresets';
import {
  canRedo as hasRedo,
  canUndo as hasUndo,
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
  type HistoryState,
} from './utils/historyStack';
import {
  clearSceneOverride,
  mergeSceneOverride,
  updateSceneLighting,
  updateShotCameraOverride,
} from './utils/sceneEdits';
import {
  isTutorialSeen,
  loadStudioSettings,
  markTutorialSeen,
  resetTutorialSeen,
  saveStudioSettings,
} from './utils/studioSettings';
import {
  getTodAtSeconds,
  parseLookSource,
  parseSetKits,
  parseTakesSource,
  parseTimelineSource,
} from './utils/studioParser';

type RailStep = TutorialRailStep;

const STEPS: Array<{ id: RailStep; label: string; tip: string; hint: string }> = [
  {
    id: 'script',
    label: 'Script',
    tip: 'Write or generate the story, then build the 3D scene',
    hint: 'Write your story (or let AI write it), then click Generate Scene.',
  },
  {
    id: 'set',
    label: 'Set & Objects',
    tip: 'Move, turn or resize anything on the stage',
    hint: 'Click an object on the stage, then drag the arrows to move it.',
  },
  {
    id: 'lighting',
    label: 'Lighting',
    tip: 'Time of day, sun, shadows and mood',
    hint: 'Pick a time of day, then fine-tune brightness and shadows.',
  },
  {
    id: 'part',
    label: 'Part Editor',
    tip: 'Change one character or prop by typing what you want',
    hint: 'Select one thing and type a change, e.g. "make her shirt red".',
  },
  {
    id: 'render',
    label: 'Render',
    tip: 'Export the final 9:16 MP4',
    hint: 'Check the preview, then export the MP4 (best on a GPU machine).',
  },
];

export interface AiStatusSummary {
  label: string;
  model: string;
  ready: boolean;
}

export type ScriptCastStyle = 'auto' | 'stick' | 'hose';

const EMPTY_EDITS: SceneEdits = { objects: {} };

function summarizeAi(status: ServerSettingsStatusDto): AiStatusSummary {
  const spec = getAiProvider(status.aiProvider);
  const p = status.aiProviders?.find((x) => x.id === spec.id);
  return {
    label: spec.label.split(' (')[0],
    model: p?.model ?? '',
    ready:
      Boolean(p?.model) &&
      (!spec.needsKey || Boolean(p?.keySet)) &&
      (spec.protocol === 'gemini' || Boolean(p?.baseUrl)),
  };
}

function cloneEdits(e?: SceneEdits): SceneEdits {
  if (!e || typeof e !== 'object') return { objects: {} };
  return JSON.parse(
    JSON.stringify({
      objects: e.objects ?? {},
      ...(e.lighting ? { lighting: e.lighting } : {}),
      ...(e.shotOverrides ? { shotOverrides: e.shotOverrides } : {}),
      ...(e.updatedAt ? { updatedAt: e.updatedAt } : {}),
    }),
  ) as SceneEdits;
}

export default function App() {
  const [activeStep, setActiveStep] = useState<RailStep>('script');
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [toolchain, setToolchain] = useState<ToolchainInfo | null>(null);

  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [viewMode, setViewMode] = useState<ViewportViewMode>('shot');
  const [gizmoMode, setGizmoMode] = useState<GizmoMode>('translate');
  const [snapEnabled, setSnapEnabled] = useState(false);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [editableObjects, setEditableObjects] = useState<EditableObjectInfo[]>(
    [],
  );

  // 50-step immutable Undo / Redo history for SceneEdits
  const [editsHistory, setEditsHistory] = useState<HistoryState<SceneEdits>>(
    () => createHistory(EMPTY_EDITS),
  );
  const sceneEdits = editsHistory.present;
  const [hasUnsavedEdits, setHasUnsavedEdits] = useState(false);

  // Local Studio Settings + Modals + 15-Step Onboarding Tutorial
  const [studioSettings, setStudioSettings] = useState<StudioSettings>(() =>
    loadStudioSettings(),
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState<boolean>(
    () => !isTutorialSeen(),
  );
  const [tutorialStep, setTutorialStep] = useState(0);

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [activeJob, setActiveJob] = useState<RenderJob | null>(null);
  const [notice, setNotice] = useState<{
    kind: 'info' | 'error';
    text: string;
  } | null>(null);
  const [newProjectOpen, setNewProjectOpen] = useState(false);

  const sseRef = useRef<EventSource | null>(null);

  const showNotice = useCallback((kind: 'info' | 'error', text: string) => {
    setNotice({ kind, text });
  }, []);

  const [aiStatus, setAiStatus] = useState<AiStatusSummary | null>(null);
  const refreshAiStatus = useCallback(() => {
    void studioApi
      .getSettings()
      .then((s) => setAiStatus(summarizeAi(s)))
      .catch(() => setAiStatus(null));
  }, []);
  useEffect(() => {
    refreshAiStatus();
  }, [refreshAiStatus]);

  const hydrateProjectState = useCallback((detail: ProjectDetail) => {
    setProject(detail);
    setEditsHistory(createHistory(cloneEdits(detail.meta.sceneEdits)));
    setHasUnsavedEdits(false);
    setSelectedObjectId(null);
    setFrame(0);
    setPlaying(false);
  }, []);

  const refreshProjectsList = useCallback(async () => {
    const res = await studioApi.listProjects();
    setProjects(res.projects);
    return res.projects;
  }, []);

  const loadProject = useCallback(
    async (id: string) => {
      try {
        const detail = await studioApi.getProject(id);
        hydrateProjectState(detail);
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Failed to load project.',
        );
      }
    },
    [hydrateProjectState, showNotice],
  );

  // Initial bootstrap
  useEffect(() => {
    let active = true;
    Promise.all([studioApi.listProjects(), studioApi.getToolchain()])
      .then(async ([projRes, tc]) => {
        if (!active) return;
        setProjects(projRes.projects);
        setToolchain(tc);
        const firstId = projRes.projects[0]?.id;
        if (firstId) {
          const detail = await studioApi.getProject(firstId);
          if (active) hydrateProjectState(detail);
        }
      })
      .catch((err) => {
        if (active) {
          showNotice(
            'error',
            err instanceof Error
              ? err.message
              : 'Failed to connect to studio server.',
          );
        }
      });
    return () => {
      active = false;
      sseRef.current?.close();
    };
  }, [hydrateProjectState, showNotice]);

  // Parse active project files deterministically for the live 3D stage
  const timeline = useMemo(
    () => parseTimelineSource(project?.files['timeline.ts'] ?? ''),
    [project],
  );
  const takes = useMemo(
    () => parseTakesSource(project?.files['takes.ts'] ?? '', timeline),
    [project, timeline],
  );
  const look = useMemo(
    () => parseLookSource(project?.files['look.ts'] ?? ''),
    [project],
  );
  const setInfo = useMemo(
    () => parseSetKits(project?.files['set.tsx'] ?? ''),
    [project],
  );
  const activeKits = project?.meta.kits?.length
    ? project.meta.kits
    : setInfo.kits;
  const lightTier: LightTier = project?.meta.lightTier ?? 'full';
  const voiceAudioUrl = project?.meta.voiceFile
    ? `/api/audio/${project.meta.voiceFile}`
    : null;

  const activeTod = useMemo(() => {
    const tSec = frame / (timeline.fps || 30);
    return getTodAtSeconds(look, tSec);
  }, [frame, timeline.fps, look]);

  const effectiveLighting: SceneLightingConfig = useMemo(
    () =>
      sceneEdits.lighting ??
      createLightingConfig(defaultPresetForTod(activeTod)),
    [sceneEdits.lighting, activeTod],
  );

  // ---------- Scene Edit Helpers (50-step Immutable Undo / Redo) ----------

  const commitSceneEdits = useCallback(
    (updater: (prev: SceneEdits) => SceneEdits) => {
      setEditsHistory((hist) => {
        const next = updater(cloneEdits(hist.present));
        return pushHistory(hist, next);
      });
      setHasUnsavedEdits(true);
    },
    [],
  );

  const handleUndo = useCallback(() => {
    setEditsHistory((hist) => {
      if (!hasUndo(hist)) return hist;
      setHasUnsavedEdits(true);
      return undoHistory(hist);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setEditsHistory((hist) => {
      if (!hasRedo(hist)) return hist;
      setHasUnsavedEdits(true);
      return redoHistory(hist);
    });
  }, []);

  // Global Ctrl+Z / Ctrl+Y / W / E / R shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName ?? '';
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        const k = e.key.toLowerCase();
        if (k === 'w') setGizmoMode('translate');
        else if (k === 'e') setGizmoMode('rotate');
        else if (k === 'r') setGizmoMode('scale');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const handleTransformObject = useCallback(
    (objectId: string, transform: SceneTransform) => {
      commitSceneEdits((prev) =>
        mergeSceneOverride(prev, objectId, { transform }),
      );
    },
    [commitSceneEdits],
  );

  const handleApplyPartPatch = useCallback(
    (objectId: string, patch: Partial<SceneObjectOverride>) => {
      commitSceneEdits((prev) => mergeSceneOverride(prev, objectId, patch));
    },
    [commitSceneEdits],
  );

  const handleResetPart = useCallback(
    (objectId: string) => {
      commitSceneEdits((prev) => clearSceneOverride(prev, objectId));
    },
    [commitSceneEdits],
  );

  const handleChangeLighting = useCallback(
    (lighting: SceneLightingConfig) => {
      commitSceneEdits((prev) => updateSceneLighting(prev, lighting));
    },
    [commitSceneEdits],
  );

  const handleUpdateShotOverride = useCallback(
    (shotName: string, override: ShotCameraOverride | null) => {
      commitSceneEdits((prev) =>
        updateShotCameraOverride(prev, shotName, override),
      );
    },
    [commitSceneEdits],
  );

  const handleResetSet = useCallback(() => {
    commitSceneEdits(() => ({ objects: {} }));
    showNotice(
      'info',
      'Reset all object positions, materials, and lighting overrides. Click Save Set to persist.',
    );
  }, [commitSceneEdits, showNotice]);

  const handleSaveSet = useCallback(async () => {
    if (!project) return;
    setBusyAction('save-set');
    setNotice(null);
    try {
      const { project: updated } = await studioApi.saveSceneEdits(
        project.id,
        sceneEdits,
      );
      setProject(updated);
      setEditsHistory(createHistory(cloneEdits(updated.meta.sceneEdits)));
      setHasUnsavedEdits(false);
      showNotice('info', 'Set layout, materials, and lighting saved.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : String(err));
    } finally {
      setBusyAction(null);
    }
  }, [project, sceneEdits, showNotice]);

  const handleUpdateSettings = useCallback((next: StudioSettings) => {
    setStudioSettings(next);
    saveStudioSettings(next);
    refreshAiStatus();
  }, [refreshAiStatus]);

  const toggleLightingMeter = useCallback(() => {
    setStudioSettings((prev) => {
      const next = { ...prev, showLightingMeter: !prev.showLightingMeter };
      saveStudioSettings(next);
      return next;
    });
  }, []);

  const toggleCaptions = useCallback(() => {
    setStudioSettings((prev) => {
      const next = { ...prev, showCaptions: !prev.showCaptions };
      saveStudioSettings(next);
      return next;
    });
  }, []);

  // ---------- Onboarding Tutorial Handlers ----------

  const openTutorial = useCallback(() => {
    resetTutorialSeen();
    setTutorialStep(0);
    setTutorialOpen(true);
  }, []);

  const closeTutorial = useCallback(() => {
    markTutorialSeen();
    setTutorialOpen(false);
  }, []);

  // ---------- Workflow Handlers ----------

  const handleCreateProject = async (payload: {
    id: string;
    title: string;
    script: string;
    lightTier: LightTier;
  }) => {
    setBusyAction('create-project');
    try {
      const created = await studioApi.createProject(payload);
      await refreshProjectsList();
      hydrateProjectState(created);
      setActiveStep('script');
      showNotice('info', `Created project "${created.id}".`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveScript = async (script: string) => {
    if (!project) return;
    try {
      const { meta } = await studioApi.updateProjectMeta(project.id, {
        script,
      });
      setProject((prev) => (prev ? { ...prev, meta } : prev));
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : String(err));
    }
  };

  const handleWriteScriptWithAi = async (
    topic: string,
    targetSeconds: number,
    castStyle: ScriptCastStyle,
  ): Promise<string | null> => {
    if (!project) return null;
    setBusyAction('write-script');
    setNotice(null);
    try {
      const familyRule =
        castStyle === 'hose'
          ? 'Use ONLY hose family characters (ids starting with hose_).'
          : castStyle === 'stick'
            ? 'Use ONLY stick family characters (ids without the hose_ prefix).'
            : '';
      const res = await studioApi.generateScript({
        projectId: project.id,
        topicOrDraft: topic,
        targetSeconds,
        ...(familyRule ? { instructions: familyRule } : {}),
      });
      const detail = await studioApi.getProject(project.id);
      // Only the meta changes; keep unsaved scene edits and undo history.
      setProject((prev) => (prev ? { ...prev, meta: detail.meta } : prev));
      void refreshProjectsList();
      showNotice(
        'info',
        `Script ready: "${res.title}". Cast: ${res.recommendedCast.join(', ') || 'auto'}. Review it, then click Generate Scene.`,
      );
      return res.script;
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : String(err));
      return null;
    } finally {
      setBusyAction(null);
    }
  };

  const handleGenerateScene = async (
    script: string,
    moodPrompt: string,
    attachments: AttachedFileRef[],
    options?: {
      userAnswers?: Record<string, string>;
      researchContext?: string;
      researchSources?: Array<{ title: string; uri: string }>;
    },
  ) => {
    if (!project) return;
    setBusyAction('generate-code');
    setNotice(null);
    try {
      if (script !== project.meta.script) {
        await studioApi.updateProjectMeta(project.id, { script });
      }
      const res = await studioApi.generateCode({
        projectId: project.id,
        extraPrompt: moodPrompt,
        autoEstimateTimeline: true,
        attachments: attachments.length > 0 ? attachments : undefined,
        userAnswers: options?.userAnswers,
        researchContext: options?.researchContext,
        researchSources: options?.researchSources,
      });
      hydrateProjectState(res.project);
      void refreshProjectsList();
      showNotice('info', `Generated 3D set & animation: ${res.summary}`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : String(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleUploadVoice = async (file: File) => {
    if (!project) return;
    setBusyAction('voice');
    setNotice(null);
    try {
      const res = await studioApi.uploadVoiceover(
        project.id,
        file,
        project.meta.script,
      );
      setProject(res.project);
      setFrame(0);
      void refreshProjectsList();
      showNotice(
        'info',
        `Voiceover aligned via ${res.engineUsed} (${res.durationSec.toFixed(1)}s, ${res.wordCount} words).`,
      );
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : String(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleRunPartPrompt = async (
    target: EditableObjectInfo,
    prompt: string,
    attachments: AttachedFileRef[],
  ) => {
    if (!project) return;
    setBusyAction('edit-part');
    setNotice(null);
    try {
      const res = await studioApi.editSelectedPart(project.id, {
        targetId: target.id,
        targetName: target.name,
        targetKind: target.kind,
        prompt,
        currentOverride: sceneEdits.objects[target.id],
        attachments: attachments.length > 0 ? attachments : undefined,
      });
      commitSceneEdits((prev) =>
        mergeSceneOverride(prev, target.id, res.patch),
      );
      showNotice('info', res.summary);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : String(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleStartRender = async (
    composition: 'Video' | 'Preview' | 'Still',
  ) => {
    if (!project) return;
    setActiveStep('render');
    setNotice(null);
    try {
      if (hasUnsavedEdits) {
        const { project: saved } = await studioApi.saveSceneEdits(
          project.id,
          sceneEdits,
        );
        setProject(saved);
        setHasUnsavedEdits(false);
      }
      const job = await studioApi.startRender(project.id, {
        composition,
        lightTier,
        frame,
      });
      setActiveJob(job);
      sseRef.current?.close();
      const es = new EventSource(
        `/api/render/jobs/${encodeURIComponent(job.id)}/stream`,
      );
      sseRef.current = es;
      es.onmessage = (ev) => {
        try {
          const next = JSON.parse(ev.data) as RenderJob;
          setActiveJob(next);
          if (next.status === 'completed' || next.status === 'failed') {
            es.close();
            void studioApi.getProject(project.id).then(setProject);
            void studioApi.getToolchain().then(setToolchain);
          }
        } catch {
          // ignore malformed event chunk
        }
      };
      es.onerror = () => {
        es.close();
      };
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : String(err));
    }
  };

  const handleInstallStudioEngine = async () => {
    setBusyAction('install-studio');
    setNotice(null);
    try {
      const res = await studioApi.installStudioEngine();
      setToolchain(res.toolchain);
      showNotice('info', 'Render engine dependencies installed.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : String(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSelectObjectFromViewport = useCallback((id: string | null) => {
    setSelectedObjectId(id);
  }, []);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#0B0F17] text-slate-100">
      {/* Strict 3-Zone Top Bar */}
      <header
        data-tutorial-target="top-bar"
        className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[#232D3F] bg-[#0B0F17] px-4 lg:px-5"
      >
        {/* Zone 1: Brand + Compact Project Selector */}
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="font-display shrink-0 whitespace-nowrap text-base font-bold tracking-tight text-slate-100">
            AnimatedShorts Studio
          </span>
          <span className="hidden text-[#2A3549] sm:inline" aria-hidden="true">
            /
          </span>
          <div className="flex items-center gap-1.5">
            <label htmlFor="project-selector" className="sr-only">
              Active Project
            </label>
            <select
              id="project-selector"
              value={project?.id ?? ''}
              onChange={(e) => void loadProject(e.target.value)}
              className="max-w-[155px] rounded-md border border-[#232D3F] bg-[#131924] px-2.5 py-1 font-mono text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setNewProjectOpen(true)}
              aria-label="Create new project"
              title="New Project"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#232D3F] bg-[#131924] text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Zone 2: 5 Clean Single-Line Workflow Links */}
        <nav
          aria-label="Studio workflow"
          className="flex items-center gap-5 text-sm font-medium"
        >
          {STEPS.map((step, idx) => {
            const active = activeStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStep(step.id)}
                aria-current={active ? 'page' : undefined}
                data-testid={`nav-${step.id}`}
                title={`Step ${idx + 1}: ${step.tip}`}
                className={`relative flex shrink-0 items-center gap-1.5 whitespace-nowrap py-4 text-sm transition-colors ${
                  active
                    ? 'text-amber-400'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-semibold ${
                    active ? 'bg-amber-500 text-slate-950' : 'bg-[#232D3F] text-slate-300'
                  }`}
                >
                  {idx + 1}
                </span>
                {step.label}
                {active && (
                  <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-amber-500" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Help (?), Settings (Gear), Primary Render CTA */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            data-testid="ai-status-chip"
            title={
              aiStatus?.ready
                ? `AI in use: ${aiStatus.label} (${aiStatus.model}). Click to change.`
                : 'No AI connected yet. Click to paste an API key.'
            }
            className={`hidden max-w-[220px] items-center gap-1.5 truncate rounded-full border px-2.5 py-1 text-[11px] md:flex ${
              aiStatus?.ready
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                : 'border-amber-500/50 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                aiStatus?.ready ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span className="truncate">
              {aiStatus?.ready
                ? `AI: ${aiStatus.label} · ${aiStatus.model}`
                : 'Connect an AI'}
            </span>
          </button>
          <button
            type="button"
            onClick={openTutorial}
            aria-label="Open 15-Step Onboarding Tutorial"
            title="Getting Started Tutorial (15 steps)"
            data-testid="open-tutorial-btn"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#232D3F] bg-[#131924] text-slate-300 transition-colors hover:border-amber-500/60 hover:text-amber-300"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open Studio Settings"
            title="Settings: AI provider and key, voice timing, export"
            data-testid="open-settings-btn"
            data-tutorial-target="settings-btn"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#232D3F] bg-[#131924] text-slate-300 transition-colors hover:border-amber-500/60 hover:text-amber-300"
          >
            <Settings className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={!project || Boolean(busyAction)}
            onClick={() => setActiveStep('render')}
            className="shrink-0 whitespace-nowrap rounded-md bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-40"
          >
            Render 9:16 Video
          </button>
        </div>
      </header>

      {/* Main 2-Pane Studio: Compact Left Control Rail + Dominant Right 3D Stage */}
      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left Control Rail */}
        <aside className="flex w-full shrink-0 flex-col border-b border-[#232D3F] bg-[#131924] lg:w-[375px] lg:border-r lg:border-b-0 xl:w-[395px]">
          {notice && (
            <div
              role="status"
              className={`flex items-center justify-between gap-3 border-b px-4 py-2 text-xs ${
                notice.kind === 'error'
                  ? 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-100'
              }`}
            >
              <span>{notice.text}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss message"
                className="rounded p-0.5 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {aiStatus && !aiStatus.ready && (
            <div
              data-testid="ai-setup-banner"
              className="flex items-center justify-between gap-3 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-[11px] text-amber-100"
            >
              <span>
                No AI connected. Paste a key for Gemini, ChatGPT, Claude or
                any other AI to write scripts and build scenes.
              </span>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="shrink-0 rounded bg-amber-500 px-2 py-1 text-[11px] font-semibold text-slate-950 hover:bg-amber-400"
              >
                Set up AI
              </button>
            </div>
          )}

          <div className="border-b border-[#1E2736] bg-[#0F1520] px-4 py-1.5 text-[11px] text-slate-400">
            <span className="font-medium text-slate-300">
              Step {STEPS.findIndex((s) => s.id === activeStep) + 1} of {STEPS.length}:
            </span>{' '}
            {STEPS.find((s) => s.id === activeStep)?.hint}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            {!project ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                Loading AnimatedShorts Studio...
              </div>
            ) : activeStep === 'script' ? (
              <ScriptGeneratePanel
                project={project}
                busyAction={busyAction}
                aiReady={aiStatus?.ready ?? false}
                onOpenSettings={() => setSettingsOpen(true)}
                onWriteScript={handleWriteScriptWithAi}
                onSaveScript={handleSaveScript}
                onGenerateScene={handleGenerateScene}
                onUploadVoice={handleUploadVoice}
              />
            ) : activeStep === 'set' ? (
              <SetObjectsPanel
                viewMode={viewMode}
                onChangeViewMode={setViewMode}
                objects={editableObjects}
                selectedObjectId={selectedObjectId}
                onSelectObject={setSelectedObjectId}
                currentOverride={
                  selectedObjectId
                    ? sceneEdits.objects[selectedObjectId]
                    : undefined
                }
                gizmoMode={gizmoMode}
                onChangeGizmoMode={setGizmoMode}
                snapEnabled={snapEnabled}
                onToggleSnap={() => setSnapEnabled((s) => !s)}
                gridMoveSnap={studioSettings.gridMoveSnap}
                gridRotSnapDeg={studioSettings.gridRotSnapDeg}
                onTransformObject={handleTransformObject}
                onApplyPatch={handleApplyPartPatch}
                onResetPart={handleResetPart}
                onOpenPartEditor={() => setActiveStep('part')}
                hasUnsavedEdits={hasUnsavedEdits}
                canUndo={hasUndo(editsHistory)}
                canRedo={hasRedo(editsHistory)}
                busyAction={busyAction}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onResetSet={handleResetSet}
                onSaveSet={handleSaveSet}
              />
            ) : activeStep === 'lighting' ? (
              <LightingPanel
                lighting={effectiveLighting}
                onChangeLighting={handleChangeLighting}
                showLightingMeter={studioSettings.showLightingMeter}
                onToggleLightingMeter={toggleLightingMeter}
                hasUnsavedEdits={hasUnsavedEdits}
                busyAction={busyAction}
                onSaveSet={handleSaveSet}
              />
            ) : activeStep === 'part' ? (
              <PartEditorPanel
                objects={editableObjects}
                selectedObjectId={selectedObjectId}
                onSelectObject={setSelectedObjectId}
                currentOverride={
                  selectedObjectId
                    ? sceneEdits.objects[selectedObjectId]
                    : undefined
                }
                busyAction={busyAction}
                hasUnsavedEdits={hasUnsavedEdits}
                onApplyPatch={handleApplyPartPatch}
                onResetPart={handleResetPart}
                onRunPartPrompt={handleRunPartPrompt}
                onSaveSet={handleSaveSet}
              />
            ) : (
              <RenderVideoPanel
                project={project}
                toolchain={toolchain}
                activeJob={activeJob}
                currentFrame={frame}
                hasUnsavedEdits={hasUnsavedEdits}
                busyAction={busyAction}
                onStartRender={handleStartRender}
                onInstallStudioEngine={handleInstallStudioEngine}
              />
            )}
          </div>
        </aside>

        {/* Right Live 3D Stage & Playback Timeline */}
        <section
          data-tutorial-target="stage-viewport"
          className="min-h-[480px] min-w-0 flex-1 lg:min-h-0"
        >
          <StageViewport
            timeline={timeline}
            stageCode={project?.files['stage.ts'] ?? ''}
            takes={takes}
            look={look}
            kits={activeKits}
            lightTier={lightTier}
            frame={frame}
            onChangeFrame={setFrame}
            playing={playing}
            onTogglePlaying={() => setPlaying((p) => !p)}
            voiceAudioUrl={voiceAudioUrl}
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            gizmoMode={gizmoMode}
            snapEnabled={snapEnabled}
            gridMoveSnap={studioSettings.gridMoveSnap}
            gridRotSnapDeg={studioSettings.gridRotSnapDeg}
            showLightingMeter={studioSettings.showLightingMeter}
            onToggleLightingMeter={toggleLightingMeter}
            showCaptions={studioSettings.showCaptions}
            onToggleCaptions={toggleCaptions}
            selectedObjectId={selectedObjectId}
            onSelectObject={handleSelectObjectFromViewport}
            sceneEdits={sceneEdits}
            onTransformObject={handleTransformObject}
            onUpdateShotOverride={handleUpdateShotOverride}
            onObjectsChange={setEditableObjects}
          />
        </section>
      </main>

      <NewProjectModal
        open={newProjectOpen}
        busy={busyAction === 'create-project'}
        onClose={() => setNewProjectOpen(false)}
        onCreate={handleCreateProject}
      />

      <SettingsModal
        open={settingsOpen}
        settings={studioSettings}
        onClose={() => {
          setSettingsOpen(false);
          refreshAiStatus();
        }}
        onUpdateSettings={handleUpdateSettings}
        onReplayTutorial={openTutorial}
      />

      <OnboardingTutorial
        open={tutorialOpen}
        stepIndex={tutorialStep}
        onChangeStep={setTutorialStep}
        onSyncRailStep={setActiveStep}
        onFinish={closeTutorial}
        onSkip={closeTutorial}
      />
    </div>
  );
}
