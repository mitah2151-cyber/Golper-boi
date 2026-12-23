import coverEkMutho from '../assets/images/cover_ek_mutho_1797942925146.jpg';
import coverMadam from '../assets/images/cover_madam_1797942922136.jpg';
import coverNokul from '../assets/images/cover_nokul_1797942924962.jpg';
import coverOshoriri from '../assets/images/cover_oshoriri_1797942924883.jpg';
import coverPetnirJamai from '../assets/images/cover_petnir_jamai_1797942925256.jpg';
import type { AudioStory } from '../data/madamTypes';

export type StoryCategory =
  | 'horror'
  | 'mystery'
  | 'romance'
  | 'thriller'
  | 'drama'
  | 'adventure';

export interface StoryCategoryMeta {
  id: StoryCategory;
  labelBn: string;
  labelEn: string;
  accentHex: string;
  tintBg: string;
  borderTint: string;
  surfaceTint: string;
}

export const STORY_CATEGORIES: StoryCategoryMeta[] = [
  {
    id: 'horror',
    labelBn: 'হরর',
    labelEn: 'Horror',
    accentHex: '#E45D6A',
    tintBg: 'rgba(228, 93, 106, 0.14)',
    borderTint: 'rgba(228, 93, 106, 0.36)',
    surfaceTint: 'rgba(130, 32, 46, 0.16)',
  },
  {
    id: 'mystery',
    labelBn: 'রহস্য',
    labelEn: 'Mystery',
    accentHex: '#D4A84F',
    tintBg: 'rgba(212, 168, 79, 0.14)',
    borderTint: 'rgba(212, 168, 79, 0.35)',
    surfaceTint: 'rgba(30, 48, 86, 0.24)',
  },
  {
    id: 'romance',
    labelBn: 'রোমান্স',
    labelEn: 'Romance',
    accentHex: '#F5A623',
    tintBg: 'rgba(245, 166, 35, 0.14)',
    borderTint: 'rgba(245, 166, 35, 0.38)',
    surfaceTint: 'rgba(245, 166, 35, 0.08)',
  },
  {
    id: 'thriller',
    labelBn: 'থ্রিলার',
    labelEn: 'Thriller',
    accentHex: '#D98E4A',
    tintBg: 'rgba(217, 142, 74, 0.14)',
    borderTint: 'rgba(217, 142, 74, 0.36)',
    surfaceTint: 'rgba(72, 40, 28, 0.18)',
  },
  {
    id: 'drama',
    labelBn: 'ড্রামা',
    labelEn: 'Drama',
    accentHex: '#E0B263',
    tintBg: 'rgba(224, 178, 99, 0.12)',
    borderTint: 'rgba(224, 178, 99, 0.32)',
    surfaceTint: 'rgba(42, 52, 68, 0.18)',
  },
  {
    id: 'adventure',
    labelBn: 'অ্যাডভেঞ্চার',
    labelEn: 'Adventure',
    accentHex: '#36B37E',
    tintBg: 'rgba(54, 179, 126, 0.13)',
    borderTint: 'rgba(54, 179, 126, 0.35)',
    surfaceTint: 'rgba(24, 72, 58, 0.16)',
  },
];

const CATEGORY_MAP = new Map<StoryCategory, StoryCategoryMeta>(
  STORY_CATEGORIES.map((c) => [c.id, c])
);

const BUILTIN_METADATA: Record<
  string,
  {
    cover: string;
    category: StoryCategory;
    descriptionBn: string;
    tagsBn: string[];
  }
> = {
  'story-madam': {
    cover: coverMadam,
    category: 'romance',
    descriptionBn:
      'ঢাকা বিশ্ববিদ্যালয়ের শ্রেণিকক্ষ থেকে কক্সবাজারের সমুদ্রতীর—রসিকতা, অভিমান, ভালোবাসা আর না-বলা স্মৃতির ১১ পর্বের পূর্ণাঙ্গ অডিও নাটক।',
    tagsBn: ['রোমান্স', 'ড্রামা'],
  },
  'story-petnir-jamai': {
    cover: coverPetnirJamai,
    category: 'horror',
    descriptionBn:
      'গ্রামের নিঝুম রাত, বাঁশঝাড়ের ছায়া আর এক অদ্ভুত বিয়ের গল্প—হাস্যরস ও ভৌতিক আবহের ৮ পর্বের অডিও নাটক।',
    tagsBn: ['হরর', 'রহস্য'],
  },
  'story-ek-mutho-bhalobasha': {
    cover: coverEkMutho,
    category: 'romance',
    descriptionBn:
      'অন্যরকম মায়া, নীরব অপেক্ষা আর জীবনের সূক্ষ্ম আবেগে গাঁথা ১০ পর্বের মন ছুঁয়ে যাওয়া অডিও কাহিনি।',
    tagsBn: ['রোমান্স', 'ড্রামা'],
  },
  'story-oshoriri': {
    cover: coverOshoriri,
    category: 'horror',
    descriptionBn:
      'গভীর রাতের অজানা উপস্থিতি আর আতঙ্কের শীতল স্পর্শ নিয়ে রচিত গা ছমছমে ভৌতিক অডিও নাটক।',
    tagsBn: ['হরর'],
  },
  'story-nokul': {
    cover: coverNokul,
    category: 'thriller',
    descriptionBn:
      'রহস্যময় চরিত্র, অপ্রত্যাশিত মোড় আর টানটান উত্তেজনার এক দুর্দান্ত অডিও থ্রিলার।',
    tagsBn: ['থ্রিলার', 'রহস্য'],
  },
};

export function inferStoryCategory(story: AudioStory): StoryCategory {
  if (story.category && CATEGORY_MAP.has(story.category as StoryCategory)) {
    return story.category as StoryCategory;
  }
  const builtIn = BUILTIN_METADATA[story.id];
  if (builtIn) return builtIn.category;

  const haystack = `${story.title} ${story.subtitle} ${story.description ?? ''}`.toLowerCase();
  if (/(ভূত|পেত্নী|অশরীরী|ভয়|আতঙ্ক|প্রেত|জিন|horror|ghost|haunt)/.test(haystack)) {
    return 'horror';
  }
  if (/(রহস্য|গোয়েন্দা|খুন|সন্দেহ|mystery|detective)/.test(haystack)) {
    return 'mystery';
  }
  if (/(থ্রিলার|উত্তেজনা|বিপদ|thriller|suspense)/.test(haystack)) {
    return 'thriller';
  }
  if (/(ভালোবাসা|প্রেম|বিয়ে|হৃদয়|রোমান্স|romance|love)/.test(haystack)) {
    return 'romance';
  }
  if (/(অভিযান|জঙ্গল|সমুদ্র|ভ্রমণ|adventure|journey)/.test(haystack)) {
    return 'adventure';
  }
  return 'drama';
}

export interface ResolvedStoryTheme {
  coverUrl: string | null;
  category: StoryCategory;
  categoryMeta: StoryCategoryMeta;
  descriptionBn: string;
  tagsBn: string[];
  accentHex: string;
  tintBg: string;
  borderTint: string;
  surfaceTint: string;
}

export function getStoryTheme(story: AudioStory | undefined): ResolvedStoryTheme {
  if (!story) {
    const fallback = CATEGORY_MAP.get('drama')!;
    return {
      coverUrl: null,
      category: 'drama',
      categoryMeta: fallback,
      descriptionBn: '',
      tagsBn: [fallback.labelBn],
      accentHex: fallback.accentHex,
      tintBg: fallback.tintBg,
      borderTint: fallback.borderTint,
      surfaceTint: fallback.surfaceTint,
    };
  }

  const builtIn = BUILTIN_METADATA[story.id];
  const category = inferStoryCategory(story);
  const categoryMeta = CATEGORY_MAP.get(category) ?? CATEGORY_MAP.get('drama')!;

  return {
    coverUrl: builtIn?.cover ?? null,
    category,
    categoryMeta,
    descriptionBn:
      story.description?.trim() ||
      builtIn?.descriptionBn ||
      `${story.tracks.length} পর্বের বাংলা অডিও নাটক — ${story.author || 'অজানা লেখক'}।`,
    tagsBn: builtIn?.tagsBn ?? [categoryMeta.labelBn],
    accentHex: categoryMeta.accentHex,
    tintBg: categoryMeta.tintBg,
    borderTint: categoryMeta.borderTint,
    surfaceTint: categoryMeta.surfaceTint,
  };
}

export function getCategoryMeta(cat: StoryCategory): StoryCategoryMeta {
  return CATEGORY_MAP.get(cat) ?? CATEGORY_MAP.get('drama')!;
}
