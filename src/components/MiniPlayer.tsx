import { BookOpen, Loader2, Pause, Play } from 'lucide-react';
import { useMemo } from 'react';
import type { AudioStory, StoryTrack } from '../data/madamTypes';
import { getStoryTheme } from '../utils/storyThemes';

interface MiniPlayerProps {
  story: AudioStory;
  track: StoryTrack | undefined;
  isPlaying: boolean;
  isLoading: boolean;
  onOpenPlayingStory: () => void;
  onTogglePlayPause: () => void;
}

export function MiniPlayer({
  story,
  track,
  isPlaying,
  isLoading,
  onOpenPlayingStory,
  onTogglePlayPause,
}: MiniPlayerProps) {
  const theme = useMemo(() => getStoryTheme(story), [story]);

  return (
    <div
      role="region"
      aria-label="চলতি গল্প"
      className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-30 border-t border-[var(--gb-border-strong)] bg-[var(--gb-surface)]/95 px-3 py-2 backdrop-blur-md lg:bottom-4 lg:left-1/2 lg:right-auto lg:w-full lg:max-w-lg lg:-translate-x-1/2 lg:rounded-2xl lg:border lg:shadow-2xl"
    >
      <div className="mx-auto flex max-w-lg items-center gap-3">
        <button
          type="button"
          onClick={onOpenPlayingStory}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
        >
          <div className="h-10 w-8 shrink-0 overflow-hidden rounded-lg bg-[var(--gb-surface-alt)]">
            {theme.coverUrl ? (
              <img
                src={theme.coverUrl}
                alt={story.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center"
                style={{ backgroundColor: theme.tintBg }}
              >
                <BookOpen
                  className="h-4 w-4"
                  style={{ color: theme.accentHex }}
                />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-serif text-xs font-bold text-[var(--gb-text)]">
              {story.title}
            </p>
            <p className="truncate text-[11px] text-[var(--gb-text-muted)]">
              {track?.title ?? (isPlaying ? 'চলছে...' : 'বিরতি')}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onTogglePlayPause}
          aria-label={isPlaying ? 'বিরতি' : 'চালু করুন'}
          className="gb-btn-press inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--gb-accent)] text-[var(--gb-accent-fg)] shadow-sm"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isPlaying ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : (
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          )}
        </button>
      </div>
    </div>
  );
}
