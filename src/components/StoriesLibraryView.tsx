import {
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FileText,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { AppStrings } from '../data/i18n';
import type { AudioStory } from '../data/madamTypes';
import { inferStoryDefaultVoice } from '../data/storiesRegistry';
import {
  type AutoBuildState,
  buildTrackSceneBlocks,
} from '../hooks/useAudioDramaPlayer';
import { formatBytesBn } from '../services/audioStorage';
import { buildLocalStoryHtml, exportLocalHtmlFile } from '../services/backupService';

interface StoriesLibraryViewProps {
  stories: AudioStory[];
  activeStoryId?: string;
  storageByStory: Map<string, { clipCount: number; totalBytes: number }>;
  byTrackId?: Map<string, number>;
  autoBuildState?: AutoBuildState;
  deletedBuiltinsCount?: number;
  strings?: AppStrings;
  onPlayStory: (storyId: string) => void;
  onAddNewStory: () => void;
  onEditStory: (story: AudioStory) => void;
  onDeleteStory: (storyId: string) => void;
  onRestoreBuiltinStories?: () => void;
  onGenerateStoryAudio?: (story: AudioStory) => void;
  onRegenerateStoryAudio?: (story: AudioStory) => void;
  onCancelAutoBuild?: (storyId: string) => void;
}

export function StoriesLibraryView({
  stories,
  activeStoryId,
  storageByStory,
  byTrackId,
  autoBuildState,
  deletedBuiltinsCount = 0,
  strings,
  onPlayStory,
  onAddNewStory,
  onEditStory,
  onDeleteStory,
  onRestoreBuiltinStories,
  onGenerateStoryAudio,
  onRegenerateStoryAudio,
  onCancelAutoBuild,
}: StoriesLibraryViewProps) {
  const [scriptModalStory, setScriptModalStory] = useState<AudioStory | null>(null);
  const [confirmDeleteStory, setConfirmDeleteStory] = useState<AudioStory | null>(
    null
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyHtml = async (story: AudioStory) => {
    const html = buildLocalStoryHtml(story);
    try {
      await navigator.clipboard.writeText(html);
      setCopiedId(story.id);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      setStatusMsg('ক্লিপবোর্ডে কপি করা যায়নি, ডাউনলোড বাটন ব্যবহার করুন।');
    }
  };

  const handleExportHtml = async (story: AudioStory) => {
    try {
      const msg = await exportLocalHtmlFile(story);
      setStatusMsg(`${story.title}: ${msg}`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'HTML এক্সপোর্ট ব্যর্থ হয়েছে।');
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--gb-border)] pb-5">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[var(--gb-text)] sm:text-3xl">
            {strings?.libraryTitle ?? 'গল্প লাইব্রেরি'}
          </h1>
          <p className="mt-1 text-sm text-[var(--gb-text-muted)]">
            মোট {stories.length}টি গল্প অফলাইন স্টোরেজে সংরক্ষিত
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {deletedBuiltinsCount > 0 && onRestoreBuiltinStories && (
            <button
              type="button"
              onClick={onRestoreBuiltinStories}
              className="gb-btn-press inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-4 py-2.5 text-xs font-bold text-[var(--gb-text)] hover:border-[var(--gb-accent)]"
            >
              <RefreshCw className="h-4 w-4 text-[var(--gb-accent)]" />
              <span>ডিফল্ট গল্প ফিরিয়ে আনুন ({deletedBuiltinsCount})</span>
            </button>
          )}
          <button
            type="button"
            onClick={onAddNewStory}
            className="gb-btn-press inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--gb-accent)] px-4 py-2.5 text-xs font-bold text-[var(--gb-accent-fg)] hover:bg-[var(--gb-accent-hover)]"
          >
            <Plus className="h-4 w-4" />
            <span>{strings?.addStory ?? 'নতুন গল্প যোগ করুন'}</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface)] px-4 py-3 text-xs text-[var(--gb-text-secondary)]">
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="shrink-0 cursor-pointer font-bold text-[var(--gb-accent)]"
          >
            বন্ধ
          </button>
        </div>
      )}

      {stories.length === 0 ? (
        <div className="gb-card rounded-2xl p-8 text-center">
          <p className="text-sm font-semibold text-[var(--gb-text)]">
            লাইব্রেরিতে কোনো গল্প নেই
          </p>
          <p className="mt-1 text-xs text-[var(--gb-text-muted)]">
            নতুন গল্প যোগ করুন অথবা মুছে ফেলা ডিফল্ট গল্প ফিরিয়ে আনুন।
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={onAddNewStory}
              className="gb-btn-press inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--gb-accent)] px-4 py-2 text-xs font-bold text-[var(--gb-accent-fg)]"
            >
              <Plus className="h-4 w-4" />
              <span>{strings?.addStory ?? 'নতুন গল্প যোগ করুন'}</span>
            </button>
            {deletedBuiltinsCount > 0 && onRestoreBuiltinStories && (
              <button
                type="button"
                onClick={onRestoreBuiltinStories}
                className="gb-btn-press inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-4 py-2 text-xs font-bold text-[var(--gb-text)]"
              >
                <RefreshCw className="h-4 w-4 text-[var(--gb-accent)]" />
                <span>ডিফল্ট গল্প ফিরিয়ে আনুন</span>
              </button>
            )}
          </div>
        </div>
      ) : (
      <div className="grid gap-4 md:grid-cols-2">
        {stories.map((story) => {
          const isCurrent = story.id === activeStoryId;
          const stats = storageByStory.get(story.id);
          const effectiveVoice = inferStoryDefaultVoice(story);
          let totalBlocks = 0;
          let cachedBlocks = 0;
          for (const tr of story.tracks) {
            const blkCount = buildTrackSceneBlocks(
              tr,
              effectiveVoice,
              story.characterDirections
            ).length;
            totalBlocks += blkCount;
            if (byTrackId) {
              cachedBlocks += Math.min(blkCount, byTrackId.get(tr.id) ?? 0);
            }
          }
          const isReady = totalBlocks > 0 && cachedBlocks >= totalBlocks;
          const isBuildingThis =
            Boolean(autoBuildState?.active) &&
            autoBuildState?.storyId === story.id;
          return (
            <div
              key={story.id}
              className={`gb-card flex flex-col justify-between gap-4 rounded-2xl p-5 transition-colors ${
                isCurrent ? 'border-[var(--gb-accent)]' : ''
              }`}
            >
              <div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <h2 className="font-serif text-xl font-bold text-[var(--gb-text)]">
                    {story.title}
                  </h2>
                  {isCurrent && (
                    <span className="text-xs font-bold text-[var(--gb-accent)]">
                      · বর্তমান গল্প
                    </span>
                  )}
                  {isBuildingThis ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--gb-accent)] tabular-nums">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      অডিও তৈরি হচ্ছে ({autoBuildState!.completedBlocks}/
                      {autoBuildState!.totalBlocks})
                    </span>
                  ) : isReady ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--gb-success)]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      অডিও প্রস্তুত
                    </span>
                  ) : null}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--gb-text-muted)] tabular-nums">
                  রচনা: {story.author} · {story.tracks.length}টি পর্ব · কণ্ঠ:{' '}
                  {story.defaultVoice}
                  {stats && stats.clipCount > 0
                    ? ` · অডিও: ${cachedBlocks}/${totalBlocks} অংশ (${formatBytesBn(stats.totalBytes)})`
                    : ` · মোট ${totalBlocks} অংশ`}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onPlayStory(story.id)}
                  className="gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--gb-accent)] px-4 py-2 text-xs font-bold text-[var(--gb-accent-fg)] hover:bg-[var(--gb-accent-hover)]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{strings?.listenBtn ?? 'শুনুন'}</span>
                </button>

                {isBuildingThis ? (
                  <button
                    type="button"
                    onClick={() => onCancelAutoBuild?.(story.id)}
                    className="gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-danger)] bg-[var(--gb-danger-soft)] px-3 py-2 text-xs font-bold text-[var(--gb-danger)]"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>থামান</span>
                  </button>
                ) : (
                  <>
                    {!isReady && onGenerateStoryAudio && (
                      <button
                        type="button"
                        onClick={() => onGenerateStoryAudio(story)}
                        className="gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--gb-text)] hover:border-[var(--gb-accent)]"
                      >
                        <Download className="h-3.5 w-3.5 text-[var(--gb-accent)]" />
                        <span>অডিও তৈরি</span>
                      </button>
                    )}
                    {cachedBlocks > 0 && onRegenerateStoryAudio && (
                      <button
                        type="button"
                        onClick={() => onRegenerateStoryAudio(story)}
                        title="আগের ভয়েস বদলে নতুন করে তৈরি করুন"
                        className="gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--gb-text)] hover:border-[var(--gb-accent)]"
                      >
                        <RefreshCw className="h-3.5 w-3.5 text-[var(--gb-accent)]" />
                        <span>আবার তৈরি</span>
                      </button>
                    )}
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setScriptModalStory(story)}
                  className="gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--gb-text-secondary)] hover:text-[var(--gb-text)]"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>{strings?.scriptBtn ?? 'স্ক্রিপ্ট'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCopyHtml(story)}
                  className="gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--gb-text-secondary)] hover:text-[var(--gb-text)]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>
                    {copiedId === story.id
                      ? (strings?.copiedBtn ?? 'কপি হয়েছে')
                      : (strings?.copyHtmlBtn ?? 'HTML কপি')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleExportHtml(story)}
                  className="gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--gb-text-secondary)] hover:text-[var(--gb-text)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>.html</span>
                </button>

                {!story.isBuiltIn && (
                  <button
                    type="button"
                    onClick={() => onEditStory(story)}
                    className="gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--gb-text-secondary)] hover:text-[var(--gb-text)]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>{strings?.editBtn ?? 'সম্পাদনা'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setConfirmDeleteStory(story)}
                  className="gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-danger)]/40 bg-[var(--gb-danger-soft)] px-3 py-2 text-xs font-semibold text-[var(--gb-danger)] hover:border-[var(--gb-danger)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{strings?.deleteBtn ?? 'মুছুন'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {/* Delete Story Confirmation Modal */}
      {confirmDeleteStory && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-story-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <div className="gb-card-elevated w-full max-w-md rounded-3xl p-6 text-[var(--gb-text)]">
            <h3
              id="confirm-delete-story-title"
              className="font-serif text-xl font-bold"
            >
              “{confirmDeleteStory.title}” গল্পটি মুছবেন?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--gb-text-secondary)]">
              গল্পটি ও এর সংরক্ষিত সব অফলাইন অডিও ক্লিপ ডিভাইস থেকে মুছে যাবে।{' '}
              {confirmDeleteStory.isBuiltIn
                ? 'প্রয়োজনে পরে “ডিফল্ট গল্প ফিরিয়ে আনুন” বাটন থেকে এটি আবার ফিরিয়ে আনতে পারবেন।'
                : 'মুছে ফেলার পর এটি পুনরুদ্ধার করা যাবে না (যদি ব্যাকআপ ZIP না থাকে)।'}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteStory(null)}
                className="gb-btn-press min-h-[42px] cursor-pointer rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-4 py-2 text-xs font-bold text-[var(--gb-text)]"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = confirmDeleteStory.id;
                  const title = confirmDeleteStory.title;
                  setConfirmDeleteStory(null);
                  onDeleteStory(id);
                  setStatusMsg(`“${title}” গল্পটি মুছে ফেলা হয়েছে।`);
                }}
                className="gb-btn-press inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--gb-danger)] px-4 py-2 text-xs font-bold text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>হ্যাঁ, মুছুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* On-demand Script Viewer Modal */}
      {scriptModalStory && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <div className="gb-card-elevated flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl text-[var(--gb-text)]">
            <div className="flex items-center justify-between border-b border-[var(--gb-border)] px-6 py-4">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-[var(--gb-accent)]" />
                <h3 className="font-serif text-lg font-bold">
                  {scriptModalStory.title} — সম্পূর্ণ স্ক্রিপ্ট
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setScriptModalStory(null)}
                aria-label="বন্ধ করুন"
                className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-xl text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6 text-sm leading-relaxed">
              {scriptModalStory.tracks.map((track) => (
                <div
                  key={track.id}
                  className="border-b border-[var(--gb-border)] pb-5 last:border-b-0"
                >
                  <h4 className="font-serif text-base font-bold text-[var(--gb-accent)]">
                    {track.title}
                  </h4>
                  <div className="mt-3 space-y-3">
                    {track.cues.map((cue) => (
                      <div key={cue.id}>
                        <p className="text-xs font-semibold text-[var(--gb-text-muted)]">
                          {cue.speaker} · {cue.delivery}
                        </p>
                        <p className="mt-0.5 text-[var(--gb-text)]">
                          {cue.text}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
