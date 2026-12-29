import type { AudioStory, ScriptCue, SfxReference, StoryTrack } from '../data/madamTypes';
import {
  OpenverseError,
  type OpenverseSfxResult,
  searchOpenverseSfx,
} from './openverseSfxService';
import type { SfxLevelMode } from './userLibraryService';

export interface DirectorSfxPlanItem {
  planId: string;
  cueId: string;
  cueIndex: number;
  cueSnippet: string;
  slot: string;
  category: 'event' | 'transition' | 'ambience';
  placement: 'before' | 'after' | 'between';
  keyword: string;
  labelBn: string;
  maxDurationMs?: number;
}

export function getEpisodeSfxCap(
  estimatedSeconds: number,
  level: SfxLevelMode
): number {
  if (level === 'off') return 0;
  if (level === 'low') return 6; // Low: strictly restrained (5-8 max per episode)
  // Medium: max 2 SFX per minute
  const mins = Math.max(1, estimatedSeconds / 60);
  return Math.max(2, Math.round(mins * 2));
}

export function getPlacementLabelBn(
  placement?: 'before' | 'after' | 'between'
): string {
  if (placement === 'before') return 'লাইনের আগে';
  if (placement === 'between') return 'দুই লাইনের মাঝে';
  return 'লাইনের পরে';
}

export function getCategoryLabelBn(
  category?: 'event' | 'transition' | 'ambience'
): string {
  if (category === 'ambience') return 'অ্যাম্বিয়েন্স';
  if (category === 'transition') return 'ট্রানজিশন';
  return 'ঘটনা';
}

interface EventRule {
  slot: string;
  labelBn: string;
  keyword: string;
  regex: RegExp;
  priority: number;
  preferredPlacement: 'before' | 'after' | 'between';
}

// Strict audible physical events ONLY — never emotions (কান্না/রাগ/ভালোবাসা) or mundane actions (হাঁটা/বসা/খাওয়া)
const AUDIBLE_EVENT_RULES: EventRule[] = [
  {
    slot: 'door_knock',
    labelBn: 'দরজায় কড়া নাড়া',
    keyword: 'door knock',
    regex:
      /(দরজায়\s*কড়া|দরজায়\s*কড়া|কড়া\s*নাড়|কড়া\s*নাড়|দরজায়\s*ধাক্কা|দরজায়\s*ধাক্কা|দরজাতে\s*.*ধাক্কা|ঠক\s*ঠক|দরজা\s*নক|\bdoor\s*knock\b)/i,
    priority: 10,
    preferredPlacement: 'after',
  },
  {
    slot: 'gunshot',
    labelBn: 'গুলির আওয়াজ',
    keyword: 'gunshot',
    regex:
      /(গুলির\s*আওয়াজ|গুলির\s*আওয়াজ|গুলি\s*চলল|গুলি\s*ছুড়|গুলি\s*ছুঁড়|বন্দুকের\s*আওয়াজ|পিস্তল.*গুলি|\bgunshot\b)/i,
    priority: 10,
    preferredPlacement: 'after',
  },
  {
    slot: 'glass_break',
    labelBn: 'কাচ ভাঙা',
    keyword: 'glass shatter',
    regex:
      /(কাচ\s*ভাঙ|কাঁচ\s*ভাঙ|গ্লাস\s*ভেঙে|জানালার\s*কাচ|চূর্ণ\s*বিচূর্ণ|\bglass\s*(break|shatter)\b)/i,
    priority: 9,
    preferredPlacement: 'after',
  },
  {
    slot: 'thunder',
    labelBn: 'বজ্রপাত',
    keyword: 'thunder',
    regex:
      /(বজ্রপাত|বজ্র\s*পড়|বিদ্যুৎ\s*চমক|মেঘের\s*গর্জন|\bthunder\b)/i,
    priority: 9,
    preferredPlacement: 'between',
  },
  {
    slot: 'phone_ring',
    labelBn: 'ফোন বাজা',
    keyword: 'phone ring',
    regex:
      /(ফোন\s*বেজে|ফোন\s*বাজছে|ফোনে\s*রিং|রিংটোন\s*বাজ|মোবাইল\s*বেজে|কল\s*এল|\bphone\s*ring\b)/i,
    priority: 8,
    preferredPlacement: 'before',
  },
  {
    slot: 'car',
    labelBn: 'গাড়ির শব্দ',
    keyword: 'car engine horn',
    regex:
      /(গাড়ির\s*হর্ন|গাড়ির\s*হর্ন|হর্ন\s*বাজ|গাড়ির\s*ইঞ্জিন|গাড়ির\s*শব্দ|গাড়ির\s*শব্দ|গাড়ি\s*থামল|গাড়ি\s*থামল|ব্রেক\s*কষল|\bcar\s*(horn|engine)\b)/i,
    priority: 7,
    preferredPlacement: 'between',
  },
  {
    slot: 'footsteps',
    labelBn: 'পায়ের শব্দ',
    keyword: 'footsteps',
    regex:
      /(পায়ের\s*শব্দ|পায়ের\s*শব্দ|পায়ের\s*আওয়াজ|পায়ের\s*আওয়াজ|পদশব্দ|খটখট\s*শব্দ|জুতার\s*শব্দ|\bfootsteps\b)/i,
    priority: 6,
    preferredPlacement: 'before',
  },
];

const AMBIENCE_RULES: Array<{
  slot: string;
  labelBn: string;
  keyword: string;
  regex: RegExp;
}> = [
  {
    slot: 'rain',
    labelBn: 'বৃষ্টির আবহ',
    keyword: 'rain loop',
    regex: /(মুষলধারে\s*বৃষ্টি|টিপটিপ\s*বৃষ্টি|রিমঝিম\s*বৃষ্টি|বৃষ্টি\s*পড়|বৃষ্টি\s*পড়|বৃষ্টি\s*শুরু|বৃষ্টি\s*হচ্ছে|\brain\b)/i,
  },
  {
    slot: 'crowd',
    labelBn: 'বাজারের আবহ',
    keyword: 'market ambience',
    regex: /(বাজারের\s*ভিড়|বাজারের\s*ভিড়|মাছ\s*বাজার|হাঁটবাজার|বাজারে\s*গিয়ে|কোলাহল|\bmarket\b)/i,
  },
  {
    slot: 'sea',
    labelBn: 'নদী/ঢেউয়ের আবহ',
    keyword: 'river ambience',
    regex: /(নদীর\s*পাড়|নদীর\s*পাড়|নদীর\s*তীর|নদীর\s*স্রোত|সমুদ্রসৈকত|ঢেউ\s*আছড়|নদীর\s*জল|\briver\b|\bocean\b)/i,
  },
  {
    slot: 'night',
    labelBn: 'রাতের ঝিঁঝি',
    keyword: 'night crickets',
    regex: /(ঝিঁঝিঁ|ঝিঁঝি|গভীর\s*রাত|নিস্তব্ধ\s*রাত|মধ্যরাত|মাঝরাত|কাককালো\s*অন্ধকার|\bcrickets\b)/i,
  },
];

const SCENE_TRANSITION_REGEX =
  /^(পরদিন\s*সকাল|পরের\s*দিন|অনেকক্ষণ\s*পর|ঘণ্টাখানেক\s*পর|কিছুক্ষণ\s*পর|সন্ধ্যার\s*পর|রাত\s*তখন|দুদিন\s*পর|এক\s*সপ্তাহ\s*পর|মাসখানেক\s*পর|এরপরের\s*দৃশ্য|দৃশ্য\s*বদল)/i;

function makeSnippet(cue: ScriptCue): string {
  const txt = (cue.text ?? '').trim();
  return txt.length > 48 ? `${txt.slice(0, 48)}…` : txt;
}

/**
 * Director SFX Planner:
 * - Strictly honors user rules: clear audible events, max 1 scene transition per break,
 *   max 1 ambience loop per scene.
 * - Zero SFX for pure emotions or mundane actions.
 * - Binds strictly to line boundaries ('before' | 'after' | 'between').
 * - Applies 'off' / 'low' (default 5-8 max) / 'medium' (max 2/min) caps.
 */
export function planDirectorSfxForTrack(
  track: StoryTrack,
  level: SfxLevelMode
): DirectorSfxPlanItem[] {
  if (level === 'off' || track.cues.length === 0) {
    return [];
  }

  const maxEventAndTransitionCount = getEpisodeSfxCap(
    track.estimatedSeconds || Math.max(60, track.cues.length * 6),
    level
  );

  // 1) Ambience: max 1 per scene (for the episode's primary environment)
  const ambiencePlan: DirectorSfxPlanItem[] = [];
  const fullText = track.cues.map((c) => c.text).join(' ');
  for (const amb of AMBIENCE_RULES) {
    if (amb.regex.test(fullText)) {
      const firstMatchIdx = track.cues.findIndex((c) => amb.regex.test(c.text));
      const idx = firstMatchIdx >= 0 ? firstMatchIdx : 0;
      const cue = track.cues[idx];
      ambiencePlan.push({
        planId: `amb_${track.id}_${amb.slot}`,
        cueId: cue.id,
        cueIndex: idx,
        cueSnippet: makeSnippet(cue),
        slot: amb.slot,
        category: 'ambience',
        placement: 'before',
        keyword: amb.keyword,
        labelBn: amb.labelBn,
      });
      break; // strictly max 1 ambience per scene
    }
  }

  // 2) Candidate audible events + scene transitions
  type ScoredCandidate = DirectorSfxPlanItem & { priority: number };
  const candidates: ScoredCandidate[] = [];
  const lastCueIdxBySlot = new Map<string, number>();

  for (let i = 0; i < track.cues.length; i++) {
    const cue = track.cues[i];
    const text = (cue.text ?? '').trim();
    if (!text) continue;

    // Scene transition (max 1 per break, spaced far apart)
    if (i > 0 && SCENE_TRANSITION_REGEX.test(text)) {
      const prevIdx = lastCueIdxBySlot.get('transition') ?? -99;
      if (i - prevIdx >= 6) {
        lastCueIdxBySlot.set('transition', i);
        candidates.push({
          planId: `tr_${cue.id}`,
          cueId: cue.id,
          cueIndex: i,
          cueSnippet: makeSnippet(cue),
          slot: 'transition',
          category: 'transition',
          placement: 'before',
          keyword: 'scene transition',
          labelBn: 'দৃশ্য বদল',
          maxDurationMs: 5000,
          priority: 5,
        });
        continue;
      }
    }

    // Audible event rules (max 1 event per line; avoid repeating same slot within 5 lines)
    for (const rule of AUDIBLE_EVENT_RULES) {
      if (!rule.regex.test(text)) continue;
      const prevIdx = lastCueIdxBySlot.get(rule.slot) ?? -99;
      if (i - prevIdx < 5) continue;
      lastCueIdxBySlot.set(rule.slot, i);

      // Avoid placing loud event directly over the first cue if dialogue
      const placement: 'before' | 'after' | 'between' =
        rule.preferredPlacement === 'between' && i < track.cues.length - 1
          ? 'between'
          : rule.preferredPlacement;

      candidates.push({
        planId: `ev_${cue.id}_${rule.slot}`,
        cueId: cue.id,
        cueIndex: i,
        cueSnippet: makeSnippet(cue),
        slot: rule.slot,
        category: 'event',
        placement,
        keyword: rule.keyword,
        labelBn: rule.labelBn,
        maxDurationMs: 5000,
        priority: rule.priority,
      });
      break;
    }
  }

  // Keep highest-priority cues up to cap, then restore chronological order
  const selectedEvents = candidates
    .sort((a, b) => b.priority - a.priority || a.cueIndex - b.cueIndex)
    .slice(0, maxEventAndTransitionCount)
    .sort((a, b) => a.cueIndex - b.cueIndex)
    .map(({ priority: _p, ...rest }) => rest);

  return [...ambiencePlan, ...selectedEvents];
}

function pickBestOpenverseResult(
  results: OpenverseSfxResult[],
  category: 'event' | 'transition' | 'ambience'
): OpenverseSfxResult | null {
  if (results.length === 0) return null;

  if (category === 'ambience') {
    const longClips = results.filter(
      (r) => typeof r.durationMs === 'number' && r.durationMs >= 8000
    );
    if (longClips.length > 0) {
      return longClips.sort(
        (a, b) => Math.abs((a.durationMs ?? 30000) - 30000) - Math.abs((b.durationMs ?? 30000) - 30000)
      )[0];
    }
    // Acceptable fallback if duration missing
    return results[0] ?? null;
  }

  // Event & transition: STRICTLY prefer short clips (<= 5 seconds); do NOT force overly long clips
  const shortClips = results.filter(
    (r) =>
      typeof r.durationMs === 'number' && r.durationMs > 200 && r.durationMs <= 5000
  );
  if (shortClips.length > 0) {
    return shortClips.sort((a, b) => (a.durationMs ?? 0) - (b.durationMs ?? 0))[0];
  }
  const slightlyLonger = results.filter(
    (r) =>
      typeof r.durationMs === 'number' && r.durationMs > 5000 && r.durationMs <= 7000
  );
  if (slightlyLonger.length > 0) {
    return slightlyLonger[0];
  }
  // If no suitable short clip is found, leave silent (per rule: "মানানসই শব্দ না পেলে জোর করে দেবে না")
  return null;
}

export async function findBestOpenverseSfxForPlan(
  item: DirectorSfxPlanItem
): Promise<SfxReference | null> {
  const resp = await searchOpenverseSfx(item.keyword, 1, 12);
  const picked = pickBestOpenverseResult(resp.results, item.category);
  if (!picked) return null;

  return {
    id: picked.id,
    url: picked.url,
    license: picked.license || 'Openverse',
    creator: picked.creator || 'Unknown creator',
    credit:
      picked.credit ||
      `${picked.creator || 'Unknown creator'} (${picked.license || 'Openverse'})`,
    title: picked.title,
    labelBn: item.labelBn,
    durationMs: picked.durationMs,
    source: picked.source,
    keyword: item.keyword,
    slot: item.slot,
    category: item.category,
    placement: item.placement,
    cueId: item.cueId,
    enabled: true,
  };
}

export interface DirectorMatchSummary {
  sfxRefs: SfxReference[];
  plannedCount: number;
  matchedCount: number;
  skippedNoMatch: number;
  rateLimited: boolean;
  errorMessage: string | null;
}

export async function autoMatchDirectorSfxForTrack(
  track: StoryTrack,
  level: SfxLevelMode,
  onProgress?: (done: number, total: number, label: string) => void
): Promise<DirectorMatchSummary> {
  const plan = planDirectorSfxForTrack(track, level);
  if (plan.length === 0) {
    return {
      sfxRefs: [],
      plannedCount: 0,
      matchedCount: 0,
      skippedNoMatch: 0,
      rateLimited: false,
      errorMessage: null,
    };
  }

  const matched: SfxReference[] = [];
  let skippedNoMatch = 0;
  let rateLimited = false;
  let errorMessage: string | null = null;
  const keywordCache = new Map<string, SfxReference | null>();

  for (let i = 0; i < plan.length; i++) {
    const item = plan[i];
    onProgress?.(
      i,
      plan.length,
      `"${item.labelBn}" (${item.keyword}) খোঁজা হচ্ছে...`
    );

    try {
      const cacheKey = `${item.category}:${item.keyword}`;
      let found: SfxReference | null;
      if (keywordCache.has(cacheKey)) {
        const cached = keywordCache.get(cacheKey);
        found = cached
          ? {
              ...cached,
              slot: item.slot,
              cueId: item.cueId,
              placement: item.placement,
              labelBn: item.labelBn,
            }
          : null;
      } else {
        found = await findBestOpenverseSfxForPlan(item);
        keywordCache.set(cacheKey, found);
      }

      if (found) {
        matched.push(found);
      } else {
        skippedNoMatch += 1;
      }
    } catch (err) {
      if (err instanceof OpenverseError && err.code === 'rate_limited') {
        rateLimited = true;
        errorMessage = err.message;
        break;
      }
      errorMessage =
        err instanceof Error
          ? err.message
          : 'Openverse থেকে SFX আনতে সমস্যা হয়েছে।';
      skippedNoMatch += 1;
    }
  }

  return {
    sfxRefs: matched,
    plannedCount: plan.length,
    matchedCount: matched.length,
    skippedNoMatch,
    rateLimited,
    errorMessage,
  };
}

export interface SfxCreditEntry {
  id: string;
  title: string;
  creator: string;
  license: string;
  credit: string;
  source?: string;
  storyTitles: string[];
}

/**
 * Collects unique SFX creator attributions across all stories for the Credits view.
 */
export function collectSfxCreditsFromStories(
  stories: AudioStory[]
): SfxCreditEntry[] {
  const byId = new Map<string, SfxCreditEntry>();

  const registerRef = (ref: SfxReference | undefined, storyTitle: string) => {
    if (!ref || ref.enabled === false || !ref.id) return;
    const existing = byId.get(ref.id);
    if (existing) {
      if (!existing.storyTitles.includes(storyTitle)) {
        existing.storyTitles.push(storyTitle);
      }
      return;
    }
    const creator =
      ref.creator?.trim() ||
      ref.credit?.split('(')[0]?.trim() ||
      'Unknown creator';
    byId.set(ref.id, {
      id: ref.id,
      title: ref.title || ref.labelBn || ref.keyword || ref.slot || 'SFX',
      creator,
      license: ref.license || 'Openverse',
      credit: ref.credit || `${creator} (${ref.license || 'Openverse'})`,
      source: ref.source,
      storyTitles: [storyTitle],
    });
  };

  for (const story of stories) {
    for (const tr of story.tracks) {
      for (const ref of tr.sfxRefs ?? []) {
        registerRef(ref, story.title);
      }
      for (const cue of tr.cues) {
        if (cue.sfxRef) registerRef(cue.sfxRef, story.title);
      }
    }
  }

  return Array.from(byId.values()).sort((a, b) =>
    a.creator.localeCompare(b.creator)
  );
}
