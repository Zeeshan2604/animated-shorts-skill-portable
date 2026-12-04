import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { studioApi } from './api/studioApi';
import { NewProjectModal } from './components/NewProjectModal';
import { PartEditorPanel } from './components/PartEditorPanel';
import { RenderVideoPanel } from './components/RenderVideoPanel';
import { ScriptGeneratePanel } from './components/ScriptGeneratePanel';
import { SetObjectsPanel } from './components/SetObjectsPanel';
import {
  StageViewport,
  type GizmoMode,
  type ViewportViewMode,
} from './components/StageViewport';
import type {
  EditableObjectInfo,
  LightTier,
  ProjectDetail,
  ProjectSummary,
  RenderJob,
  SceneEdits,
  SceneObjectOverride,
  SceneTransform,
  ToolchainInfo,
} from './types/studio';
import { clearSceneOverride, mergeSceneOverride } from './utils/sceneEdits';
import {
  parseLookSource,
  parseSetKits,
  parseTakesSource,
  parseTimelineSource,
} from './utils/studioParser';

type RailStep = 'script' | 'set' | 'part' | 'render';

const STEPS: Array<{ id: RailStep; label: string }> = [
  { id: 'script', label: 'Script' },
  { id: 'set', label: 'Set & Objects' },
  { id: 'part', label: 'Part Editor' },
  { id: 'render', label: 'Render' },
];

const EMPTY_EDITS: SceneEdits = { objects: {} };

function cloneEdits(e?: SceneEdits): SceneEdits {
  if (!e?.objects) return { objects: {} };
  return {
    objects: JSON.parse(JSON.stringify(e.objects)) as Record<
      string,
      SceneObjectOverride
    >,
    updatedAt: e.updatedAt,
  };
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
  const [editableObjects, setEditableObjects] = useState<EditableObjectInfo[]>([]);

  const [sceneEdits, setSceneEdits] = useState<SceneEdits>(EMPTY_EDITS);
  const [undoStack, setUndoStack] = useState<SceneEdits[]>([]);
  const [hasUnsavedEdits, setHasUnsavedEdits] = useState(false);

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

  const hydrateProjectState = useCallback((detail: ProjectDetail) => {
    setProject(detail);
    setSceneEdits(cloneEdits(detail.meta.sceneEdits));
    setUndoStack([]);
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
  const activeKits = project?.meta.kits?.length ? project.meta.kits : setInfo.kits;
  const lightTier: LightTier = project?.meta.lightTier ?? 'full';
  const voiceAudioUrl = project?.meta.voiceFile
    ? `/api/audio/${project.meta.voiceFile}`
    : null;

  // ---------- Scene Edit Helpers ----------

  const commitSceneEdits = useCallback(
    (updater: (prev: SceneEdits) => SceneEdits) => {
      setSceneEdits((prev) => {
        const next = updater(prev);
        setUndoStack((stack) => [...stack.slice(-24), cloneEdits(prev)]);
        setHasUnsavedEdits(true);
        return next;
      });
    },
    [],
  );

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

  const handleUndo = useCallback(() => {
    setUndoStack((stack) => {
      if (stack.length === 0) return stack;
      const previous = stack[stack.length - 1];
      setSceneEdits(previous);
      setHasUnsavedEdits(true);
      return stack.slice(0, -1);
    });
  }, []);

  const handleResetSet = useCallback(() => {
    commitSceneEdits(() => ({ objects: {} }));
    showNotice('info', 'Reset all object positions and material overrides. Click Save Set to persist.');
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
      setSceneEdits(cloneEdits(updated.meta.sceneEdits));
      setHasUnsavedEdits(false);
      showNotice('info', 'Set layout and object overrides saved.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : String(err));
    } finally {
      setBusyAction(null);
    }
  }, [project, sceneEdits, showNotice]);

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
      const { meta } = await studioApi.updateProjectMeta(project.id, { script });
      setProject((prev) => (prev ? { ...prev, meta } : prev));
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : String(err));
    }
  };

  const handleGenerateScene = async (script: string, moodPrompt: string) => {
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
        `Voiceover aligned (${res.durationSec.toFixed(1)}s, ${res.wordCount} words).`,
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
      // Persist any unsaved set edits automatically before exporting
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
      <header className="flex h-14 shrink-0 items-center justify-between gap-6 border-b border-[#232D3F] bg-[#0B0F17] px-5">
        {/* Zone 1: Brand + Compact Project Selector */}
        <div className="flex min-w-0 items-center gap-3">
          <span className="font-display text-base font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0">
            AnimatedShorts Studio
          </span>
          <span className="hidden sm:inline text-[#2A3549]" aria-hidden="true">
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
              className="max-w-[165px] rounded-md border border-[#232D3F] bg-[#131924] px-2.5 py-1 font-mono text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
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

        {/* Zone 2: 4 Clean Single-Line Workflow Links */}
        <nav
          aria-label="Studio workflow"
          className="flex items-center gap-6 text-sm font-medium"
        >
          {STEPS.map((step) => {
            const active = activeStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStep(step.id)}
                aria-current={active ? 'page' : undefined}
                data-testid={`nav-${step.id}`}
                className={`relative py-4 text-sm transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-amber-400'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {step.label}
                {active && (
                  <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-amber-500" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Render CTA */}
        <button
          type="button"
          disabled={!project || Boolean(busyAction)}
          onClick={() => setActiveStep('render')}
          className="rounded-md bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-40 whitespace-nowrap shrink-0"
        >
          Render 9:16 Video
        </button>
      </header>

      {/* Main 2-Pane Studio: Compact Left Control Rail + Dominant Right 3D Stage */}
      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left Control Rail */}
        <aside className="flex w-full shrink-0 flex-col border-b border-[#232D3F] bg-[#131924] lg:w-[370px] lg:border-r lg:border-b-0 xl:w-[390px]">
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

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            {!project ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                Loading AnimatedShorts Studio...
              </div>
            ) : activeStep === 'script' ? (
              <ScriptGeneratePanel
                project={project}
                busyAction={busyAction}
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
                gizmoMode={gizmoMode}
                onChangeGizmoMode={setGizmoMode}
                snapEnabled={snapEnabled}
                onToggleSnap={() => setSnapEnabled((s) => !s)}
                onTransformObject={handleTransformObject}
                onOpenPartEditor={() => setActiveStep('part')}
                hasUnsavedEdits={hasUnsavedEdits}
                canUndo={undoStack.length > 0}
                busyAction={busyAction}
                onUndo={handleUndo}
                onResetSet={handleResetSet}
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
        <section className="min-h-[480px] min-w-0 flex-1 lg:min-h-0">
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
            selectedObjectId={selectedObjectId}
            onSelectObject={handleSelectObjectFromViewport}
            sceneEdits={sceneEdits}
            onTransformObject={handleTransformObject}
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
    </div>
  );
}
