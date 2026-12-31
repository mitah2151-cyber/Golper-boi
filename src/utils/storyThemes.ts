import coverEkMutho from '../assets/images/cover_ek_mutho_1797942925146.jpg';
import coverMadam from '../assets/images/cover_madam_1797942922136.jpg';
import coverNokul from '../assets/images/cover_nokul_1797942924962.jpg';
import coverOshoriri from '../assets/images/cover_oshoriri_1797942924883.jpg';
import coverPetnirJamai from '../assets/images/cover_petnir_jamai_1797942925256.jpg';
import coverSolaimanerPora from '../assets/images/solaimaner_pora_cover_1798291420484.jpg';
import coverHmFacebookShoshur from '../assets/images/hm_facebook_shoshur_1798296221009.jpg';
import coverHmLocalBus from '../assets/images/hm_local_bus_1798296221306.jpg';
import coverHmHawker from '../assets/images/hm_hawker_1798296221393.jpg';
import coverHmBlackmail from '../assets/images/hm_blackmail_1798296223306.jpg';
import coverHmNimontron from '../assets/images/hm_nimontron_1798296220361.jpg';
import coverHmAbegAgain from '../assets/images/hm_abeg_again_1798296239020.jpg';
import coverHmDustami from '../assets/images/hm_dustami_1798296240103.jpg';
import coverHmSurpriseAgain from '../assets/images/hm_surprise_again_1798296241316.jpg';
import coverHmBeerBolod from '../assets/images/hm_beer_bolod_1798296241765.jpg';
import coverHmShoshurerOnko from '../assets/images/hm_shoshurer_onko_1798296241924.jpg';
import coverHimuDhrubotara from '../assets/images/himu_dhrubotara_cover_1798709595819.jpg';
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
    cover?: string;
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
  'story-solaimaner-pora': {
    cover: coverSolaimanerPora,
    category: 'drama',
    descriptionBn:
      'রাতের চায়ের দোকানে এক এতিম কিশোর ও ভবঘুরে পথিকের অদ্ভুত মায়ার গল্প—অক্ষর শেখার আনন্দ, অপেক্ষা আর বাবা-ছেলের মতো অটুট বন্ধনের ২ পর্বের হৃদয়ছোঁয়া অডিও নাটক।',
    tagsBn: ['ড্রামা', 'আবেগময়'],
  },
  'story-himu-dhrubotara': {
    cover: coverHimuDhrubotara,
    category: 'mystery',
    descriptionBn:
      'ভরা জোছনার গভীর রাতে ছিনতাইকারীর কবলে পড়া হিমু, থানার ওসি সাহেবের সাথে রহস্যময় কথোপকথন আর বারান্দায় দাঁড়িয়ে থাকা নীল শাড়ির রূপা।',
    tagsBn: ['রহস্য', 'ড্রামা'],
  },
  'story-hm-facebook-pagol-shoshur': {
    cover: coverHmFacebookShoshur,
    category: 'drama',
    descriptionBn:
      'বাসর রাতে শ্বশুরের ফ্রেন্ড রিকোয়েস্ট থেকে শুরু করে চাঁদে যাওয়ার রকেট পোস্ট—ফেসবুক পাগল শ্বশুরকে নিয়ে এক জামাইয়ের হাস্যরসাত্মক ভোগান্তির গল্প।',
    tagsBn: ['হাস্যরস', 'ড্রামা'],
  },
  'story-hm-local-bus': {
    cover: coverHmLocalBus,
    category: 'drama',
    descriptionBn:
      'এক ফেসওয়াশ মাখার পর লোকাল বাসে হঠাৎ সুন্দরী মেয়েদের প্রেমের প্রস্তাব—আর শেষমেশ অপ্রত্যাশিত এক হাস্যরসাত্মক মোড়।',
    tagsBn: ['হাস্যরস', 'ড্রামা'],
  },
  'story-hm-hawker': {
    cover: coverHmHawker,
    category: 'drama',
    descriptionBn:
      'গার্লফ্রেন্ডের অদ্ভুত চ্যালেঞ্জে প্লেনের ভেতরে দাঁতের ব্রাশ হকারি—আর দেশে ফিরে এয়ারপোর্টে অবিশ্বাস্য সংবর্ধনা!',
    tagsBn: ['হাস্যরস', 'ড্রামা'],
  },
  'story-hm-blackmail': {
    cover: coverHmBlackmail,
    category: 'drama',
    descriptionBn:
      'ফেসবুকে ছদ্মনামের ছেলের লেখার ভক্ত হয়ে আব্বু যখন মনের গোপন কথা বলে ফেলেন—তারপর এক দারুণ মিষ্টি-হাসির ব্ল্যাকমেইল!',
    tagsBn: ['হাস্যরস', 'ড্রামা'],
  },
  'story-hm-nimontron': {
    cover: coverHmNimontron,
    category: 'drama',
    descriptionBn:
      'প্রাক্তন প্রেমিকার বউভাতে তিন দিন না খেয়ে হাজির হওয়া এক প্রেমিক আর তার অভিনব হ্যান্ড মাইক উপহার!',
    tagsBn: ['হাস্যরস', 'ড্রামা'],
  },
  'story-hm-abeg-again': {
    cover: coverHmAbegAgain,
    category: 'drama',
    descriptionBn:
      'ঈদ মার্কেটে সাংবাদিকের মাইক কেড়ে নিয়ে লাইভ টিভিতে প্রেমিকদের দুঃখের মহাকাব্য—আর আব্বার অপ্রত্যাশিত মেসেজ!',
    tagsBn: ['হাস্যরস', 'ড্রামা'],
  },
  'story-hm-dustami': {
    cover: coverHmDustami,
    category: 'drama',
    descriptionBn:
      'বাচ্চা মেয়ের সাথে দুষ্টামি করে চোখ মারার শাস্তি, ঢিলে প্যান্ট হাতে দৌড় আর অভিনয় কোচিং করা নাটুকে প্রেমিকার তাণ্ডব!',
    tagsBn: ['হাস্যরস', 'ড্রামা'],
  },
  'story-hm-surprise-again': {
    cover: coverHmSurpriseAgain,
    category: 'drama',
    descriptionBn:
      'কুরিয়ারে প্রেমিকের পাঠানো সারপ্রাইজ ব্যাগ খুলতেই গন্ধে বমি—তারপর লুকানো চিঠি আর নাবিলার আলকাতরা-প্রতিশোধ!',
    tagsBn: ['হাস্যরস', 'ড্রামা'],
  },
  'story-hm-beer-bolod': {
    cover: coverHmBeerBolod,
    category: 'drama',
    descriptionBn:
      'বাচ্চা কুকুর তাড়িয়ে সুন্দরী মেয়ের চোখে বীর সেজে দাঁড়ানো—কিন্তু রিকশায় তুলে দেওয়ার পরই এল অদ্ভুত এক মেসেজ!',
    tagsBn: ['হাস্যরস', 'ড্রামা'],
  },
  'story-hm-shoshurer-onko': {
    cover: coverHmShoshurerOnko,
    category: 'drama',
    descriptionBn:
      'অংকের মাস্টার শ্বশুরের পাশে ঘুম, গভীর রাতে ভূতের ভয় আর প্রতিটি ভুলের শাস্তি হিসেবে ক্লাস সেভেনের পাটিগণিত!',
    tagsBn: ['হাস্যরস', 'ড্রামা'],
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
    coverUrl: story.coverImage?.trim() || builtIn?.cover || null,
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
