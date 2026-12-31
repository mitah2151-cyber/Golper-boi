import { BookOpen, Loader2, Pause, Play } from 'lucide-react';
import { useMemo } from 'react';
import { useUiText } from '../data/i18n';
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
  const { t } = useUiText();

  return (
    <div
      role="region"
      aria-label={t('চলতি গল্প', 'Now playing')}
      className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-30 border-t border-[var(--gb-border)] bg-[var(--gb-surface)]/95 px-4 py-2.5 backdrop-blur-md lg:bottom-4 lg:left-1/2 lg:right-auto lg:w-full lg:max-w-lg lg:-translate-x-1/2 lg:rounded-2xl lg:border lg:shadow-[var(--gb-shadow)]"
    >
      <div className="mx-auto flex max-w-lg items-center gap-3">
        <button
          type="button"
          onClick={onOpenPlayingStory}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
        >
          <div className="h-11 w-9 shrink-0 overflow-hidden rounded-lg bg-[var(--gb-surface-alt)]">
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
            <p className="gb-text-body truncate font-serif font-bold text-[var(--gb-text)]">
              {story.title}
            </p>
            <p className="gb-text-meta truncate text-[var(--gb-text-muted)]">
              {track?.title ?? (isPlaying ? t('চলছে...', 'Playing...') : t('বিরতি', 'Paused'))}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onTogglePlayPause}
          aria-label={isPlaying ? t('বিরতি', 'Pause') : t('চালু করুন', 'Play')}
          className="gb-btn-press inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]"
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
