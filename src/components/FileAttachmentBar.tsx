import React, { useRef, useState } from 'react';
import {
  FileCode2,
  FileImage,
  FileText,
  Film,
  Music,
  Paperclip,
  X,
} from 'lucide-react';
import type { AttachedFileRef } from '../types/studio';

interface FileAttachmentBarProps {
  attachments: AttachedFileRef[];
  onChange: (next: AttachedFileRef[]) => void;
  compact?: boolean;
  helperText?: string;
  tutorialTarget?: string;
}

const CODE_EXTS = new Set([
  'ts',
  'tsx',
  'js',
  'jsx',
  'mjs',
  'cjs',
  'py',
  'json',
  'css',
  'html',
  'glsl',
  'frag',
  'vert',
  'yaml',
  'yml',
  'sh',
]);

const TEXT_EXTS = new Set(['txt', 'md', 'csv', 'srt', 'vtt', 'xml', 'svg']);

function classifyFile(file: File): AttachedFileRef['kind'] {
  const mime = (file.type || '').toLowerCase();
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  if (CODE_EXTS.has(ext)) return 'code';
  return 'document';
}

function readAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
    reader.readAsText(file);
  });
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const FileAttachmentBar: React.FC<FileAttachmentBarProps> = ({
  attachments,
  onChange,
  compact = false,
  helperText = 'Drop or browse any reference file (code, images, video, audio, notes)',
  tutorialTarget,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const ingestFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const added: AttachedFileRef[] = [];

    for (const file of Array.from(fileList).slice(0, 8)) {
      const kind = classifyFile(file);
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      const ref: AttachedFileRef = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
        kind,
      };
      try {
        if (kind === 'image' && file.size <= 4 * 1024 * 1024) {
          ref.dataUrl = await readAsDataUrl(file);
        } else if (
          (kind === 'code' ||
            TEXT_EXTS.has(ext) ||
            file.type.startsWith('text/')) &&
          file.size <= 160 * 1024
        ) {
          ref.textContent = (await readAsText(file)).slice(0, 80000);
        }
      } catch {
        // Keep metadata reference even if local content read fails
      }
      added.push(ref);
    }

    onChange([...attachments, ...added].slice(0, 10));
  };

  const removeItem = (id: string) => {
    onChange(attachments.filter((item) => item.id !== id));
  };

  const renderIcon = (kind: AttachedFileRef['kind']) => {
    switch (kind) {
      case 'code':
        return <FileCode2 className="h-3.5 w-3.5 shrink-0 text-amber-400" />;
      case 'image':
        return <FileImage className="h-3.5 w-3.5 shrink-0 text-sky-400" />;
      case 'video':
        return <Film className="h-3.5 w-3.5 shrink-0 text-violet-400" />;
      case 'audio':
        return <Music className="h-3.5 w-3.5 shrink-0 text-emerald-400" />;
      default:
        return <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />;
    }
  };

  return (
    <div
      data-tutorial-target={tutorialTarget}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        void ingestFiles(e.dataTransfer.files);
      }}
      className={`rounded-md border border-dashed transition-colors ${
        dragging
          ? 'border-amber-400 bg-amber-500/10'
          : 'border-[#232D3F] bg-[#0B0F17]/70'
      } ${compact ? 'p-2' : 'p-2.5'}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[11px] text-slate-400">
          {dragging ? 'Release to attach files' : helperText}
        </span>
        <input
          ref={inputRef}
          type="file"
          accept="*/*"
          multiple
          className="hidden"
          onChange={(e) => {
            void ingestFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          title="Attach code, image, video, audio, or document files as context"
          className="flex shrink-0 items-center gap-1 rounded border border-[#232D3F] bg-[#131924] px-2 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:border-amber-500/60 hover:text-amber-300 whitespace-nowrap"
        >
          <Paperclip className="h-3 w-3" />
          <span>Attach Files</span>
        </button>
      </div>

      {attachments.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="flex max-w-full items-center gap-1.5 rounded border border-[#232D3F] bg-[#131924] px-2 py-1 text-[11px] text-slate-200"
            >
              {renderIcon(att.kind)}
              <span className="max-w-[140px] truncate">{att.name}</span>
              <span className="font-mono text-[10px] text-slate-500">
                {formatSize(att.size)}
              </span>
              <button
                type="button"
                aria-label={`Remove ${att.name}`}
                onClick={() => removeItem(att.id)}
                className="rounded p-0.5 text-slate-400 hover:text-rose-300"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
