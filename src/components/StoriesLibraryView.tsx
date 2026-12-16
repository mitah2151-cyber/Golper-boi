import { BookOpen, Copy, Download, Edit3, FileText, Play, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { AppStrings } from '../data/i18n';
import type { AudioStory } from '../data/madamTypes';
import { formatBytesBn } from '../services/audioStorage';
import { buildLocalStoryHtml, exportLocalHtmlFile } from '../services/backupService';

interface StoriesLibraryViewProps {
  stories: AudioStory[];
  activeStoryId?: string;
  storageByStory: Map<string, { clipCount: number; totalBytes: number }>;
  strings?: AppStrings;
  onPlayStory: (storyId: string) => void;
  onAddNewStory: () => void;
  onEditStory: (story: AudioStory) => void;
  onDeleteStory: (storyId: string) => void;
}

export function StoriesLibraryView({
  stories,
  activeStoryId,
  storageByStory,
  strings,
  onPlayStory,
  onAddNewStory,
  onEditStory,
  onDeleteStory,
}: StoriesLibraryViewProps) {
  const [scriptModalStory, setScriptModalStory] = useState<AudioStory | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyHtml = async (story: AudioStory) => {
    const html = buildLocalStoryHtml(story);
    try {
      await navigator.clipboard.writeText(html);
      setCopiedId(story.id);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      setStatusMsg('ক্লিপবোর্ডে কপি করা যায়নি, ডাউনলোড বাটন ব্যবহার করুন।');
    }
  };

  const handleExportHtml = async (story: AudioStory) => {
    try {
      const msg = await exportLocalHtmlFile(story);
      setStatusMsg(`${story.title}: ${msg}`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'HTML এক্সপোর্ট ব্যর্থ হয়েছে।');
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#262320] pb-5">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#F4F1EA]">
            {strings?.libraryTitle ?? 'গল্প লাইব্রেরি'}
          </h1>
          <p className="mt-1 text-xs text-[#A8A29E]">
            মোট {stories.length}টি গল্প অফলাইন SQLite ডেটাবেসে সংরক্ষিত
          </p>
        </div>

        <button
          type="button"
          onClick={onAddNewStory}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 bg-[#D95D39] px-4 py-2.5 text-xs font-bold text-[#11100F] transition-colors hover:bg-[#E46F4D]"
        >
          <Plus className="h-4 w-4" />
          <span>{strings?.addStory ?? 'নতুন গল্প যোগ করুন'}</span>
        </button>
      </div>

      {statusMsg && (
        <div className="flex items-center justify-between border border-[#2F2B28] bg-[#181614] px-4 py-3 text-xs text-[#D6CFC4]">
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="cursor-pointer font-semibold text-[#D95D39]"
          >
            বন্ধ
          </button>
        </div>
      )}

      <div className="divide-y divide-[#262320] border border-[#262320] bg-[#161412]">
        {stories.map((story) => {
          const isCurrent = story.id === activeStoryId;
          const stats = storageByStory.get(story.id);
          return (
            <div key={story.id} className="p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <h2 className="font-serif text-xl font-bold text-[#F4F1EA]">
                      {story.title}
                    </h2>
                    {isCurrent && (
                      <span className="text-xs font-semibold text-[#D95D39]">
                        · বর্তমান গল্প
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#A8A29E] tabular-nums">
                    রচনা: {story.author} · {story.tracks.length}টি পর্ব · কণ্ঠ:{' '}
                    {story.defaultVoice}
                    {stats && stats.clipCount > 0
                      ? ` · অডিও সংরক্ষিত: ${stats.clipCount} অংশ (${formatBytesBn(stats.totalBytes)})`
                      : ' · অডিও এখনো ডাউনলোড হয়নি'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onPlayStory(story.id)}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 bg-[#D95D39] px-3.5 py-2 text-xs font-bold text-[#11100F]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>{strings?.listenBtn ?? 'শুনুন'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScriptModalStory(story)}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 border border-[#2F2B28] bg-[#1D1A17] px-3 py-2 text-xs font-semibold text-[#D6CFC4] hover:border-[#F4F1EA]"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>{strings?.scriptBtn ?? 'স্ক্রিপ্ট'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyHtml(story)}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 border border-[#2F2B28] bg-[#1D1A17] px-3 py-2 text-xs font-semibold text-[#D6CFC4] hover:border-[#F4F1EA]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>
                      {copiedId === story.id
                        ? (strings?.copiedBtn ?? 'কপি হয়েছে')
                        : (strings?.copyHtmlBtn ?? 'HTML কপি')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExportHtml(story)}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 border border-[#2F2B28] bg-[#1D1A17] px-3 py-2 text-xs font-semibold text-[#D6CFC4] hover:border-[#F4F1EA]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>.html</span>
                  </button>

                  {!story.isBuiltIn && (
                    <>
                      <button
                        type="button"
                        onClick={() => onEditStory(story)}
                        className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 border border-[#2F2B28] bg-[#1D1A17] px-3 py-2 text-xs font-semibold text-[#D6CFC4] hover:border-[#F4F1EA]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>{strings?.editBtn ?? 'সম্পাদনা'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteStory(story.id)}
                        className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 border border-[#45241D] bg-[#211512] px-3 py-2 text-xs font-semibold text-[#F4A28C] hover:border-[#D95D39]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{strings?.deleteBtn ?? 'মুছুন'}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* On-demand Script Viewer Modal */}
      {scriptModalStory && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col border border-[#2F2B28] bg-[#191715] text-[#F4F1EA]">
            <div className="flex items-center justify-between border-b border-[#262320] px-5 py-4">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#D95D39]" />
                <h3 className="font-serif text-lg font-bold">
                  {scriptModalStory.title} — সম্পূর্ণ স্ক্রিপ্ট
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setScriptModalStory(null)}
                aria-label="বন্ধ করুন"
                className="cursor-pointer p-1 text-[#A8A29E] hover:text-[#F4F1EA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5 text-sm leading-relaxed">
              {scriptModalStory.tracks.map((track) => (
                <div key={track.id} className="border-b border-[#262320] pb-5">
                  <h4 className="font-serif text-base font-bold text-[#D95D39]">
                    {track.title}
                  </h4>
                  <div className="mt-3 space-y-3">
                    {track.cues.map((cue) => (
                      <div key={cue.id}>
                        <p className="text-xs font-semibold text-[#A8A29E]">
                          {cue.speaker} · {cue.delivery}
                        </p>
                        <p className="mt-0.5 text-[#F4F1EA]">{cue.text}</p>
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
