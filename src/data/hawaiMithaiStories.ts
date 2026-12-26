import type {
  AudioStory,
  ScriptCharacterDirection,
  ScriptCue,
  VoiceCastProfile,
} from './madamTypes';

function estimateSeconds(cues: ScriptCue[]): number {
  const totalChars = cues.reduce((sum, c) => sum + c.text.length, 0);
  return Math.max(25, Math.round(totalChars / 13.5 + cues.length * 0.4));
}

function buildCues(
  storyId: string,
  narrator: string,
  rows: ReadonlyArray<readonly [string, string]>
): ScriptCue[] {
  return rows.map(([speaker, text], idx) => ({
    id: `${storyId}-ep1-c${idx + 1}`,
    episode: 1,
    pdfPage: 1,
    speaker,
    isNarration: speaker === narrator,
    delivery: speaker === narrator ? 'রসিক বর্ণনা' : 'স্বাভাবিক সংলাপ',
    text,
  }));
}

export const HAWAI_MITHAI_VOICE_CAST: VoiceCastProfile[] = [
  {
    speaker: "জামাই",
    roleTitle: "গল্পের কথক",
    voiceDescription: "তরুণ, রসিক, অসহায় ভঙ্গি",
    prebuiltVoice: "Puck",
    gender: "male",
    styleDirective: "Young, witty, exasperated yet affectionate Bangladeshi male narrator voice with lively comic timing and helpless humor",
  },
  {
    speaker: "শ্বশুর",
    roleTitle: "ফেসবুক পাগল শ্বশুর",
    voiceDescription: "বয়স্ক, উৎসাহী, আবেগী গলা",
    prebuiltVoice: "Charon",
    gender: "male",
    styleDirective: "Older Bangladeshi father-in-law voice, overly enthusiastic, dramatic, innocent, and proudly emotional online",
  },
  {
    speaker: "বস",
    roleTitle: "অফিসের বস",
    voiceDescription: "ভারী গলা, হাসতে হাসতে কথা",
    prebuiltVoice: "Charon",
    gender: "male",
    styleDirective: "Deep-voiced Bangladeshi boss speaking while laughing uncontrollably with amused disbelief",
  },
  {
    speaker: "ছেলে",
    roleTitle: "পাড়ার তরুণ",
    voiceDescription: "পাড়ার তরুণ, নিরীহ ভাব",
    prebuiltVoice: "Fenrir",
    gender: "male",
    styleDirective: "Innocent, cheeky young Bangladeshi neighborhood guy delivering deadpan sarcastic humor",
  },
  {
    speaker: "কথক",
    roleTitle: "গল্পের কথক",
    voiceDescription: "তরুণ, রসিক, আত্মবিশ্বাসী থেকে হতভম্ব",
    prebuiltVoice: "Puck",
    gender: "male",
    styleDirective: "Young, funny, self-deprecating Bangladeshi male narrator bursting with sudden comic pride before hilarious shock",
  },
  {
    speaker: "মেয়ে ১",
    roleTitle: "বাসের তরুণী",
    voiceDescription: "উচ্ছ্বসিত ও অদ্ভুত রোমান্টিক",
    prebuiltVoice: "Zephyr",
    gender: "female",
    styleDirective: "Excited, overly enthusiastic young Bangladeshi female voice acting comically smitten and slightly eccentric",
  },
  {
    speaker: "মেয়ে ২",
    roleTitle: "দ্বিতীয় তরুণী",
    voiceDescription: "দৃঢ় ও নাটকীয়",
    prebuiltVoice: "Kore",
    gender: "female",
    styleDirective: "Bold, assertive, possessive young Bangladeshi woman voice with comic dramatic intensity",
  },
  {
    speaker: "মেয়ে ৩",
    roleTitle: "তিন তরুণী",
    voiceDescription: "উত্তেজিত ও একসঙ্গে কথা",
    prebuiltVoice: "Zephyr",
    gender: "female",
    styleDirective: "Animated, excited young Bangladeshi female voice demanding romance playfully",
  },
  {
    speaker: "হেলপার",
    roleTitle: "বাসের হেলপার",
    voiceDescription: "রুক্ষ, দ্রুত ও স্পষ্ট গলা",
    prebuiltVoice: "Charon",
    gender: "male",
    styleDirective: "Rough, blunt, loud Bangladeshi bus helper voice shifting from scolding to casually alarming",
  },
  {
    speaker: "গার্লফ্রেন্ড",
    roleTitle: "প্রেমিকা",
    voiceDescription: "চঞ্চল, জেদি ও পরে নাটুকে",
    prebuiltVoice: "Kore",
    gender: "female",
    styleDirective: "Sassy, demanding young Bangladeshi girlfriend switching seamlessly to overly sweet baby-talk and dramatic sympathy",
  },
  {
    speaker: "সাহেব",
    roleTitle: "বিদেশি যাত্রী",
    voiceDescription: "বয়স্ক, বিদেশি টানে বাংলা",
    prebuiltVoice: "Charon",
    gender: "male",
    styleDirective: "Older friendly foreign gentleman speaking Bengali with a warm, distinct foreign accent and delighted admiration",
  },
  {
    speaker: "এয়ার হোস্টেস",
    roleTitle: "বিমানবালা",
    voiceDescription: "কোমল, ভদ্র ও সহানুভূতিশীল",
    prebuiltVoice: "Zephyr",
    gender: "female",
    styleDirective: "Gentle, polite, softly sympathetic female flight attendant voice",
  },
  {
    speaker: "লোক",
    roleTitle: "এয়ারপোর্টের যাত্রী",
    voiceDescription: "স্বাভাবিক ও কৌতূহলী",
    prebuiltVoice: "Fenrir",
    gender: "male",
    styleDirective: "Casual everyday Bangladeshi man speaking matter-of-factly at a crowded airport",
  },
  {
    speaker: "আব্বু",
    roleTitle: "বাবা",
    voiceDescription: "পরিণত পুরুষ, কখনো ভক্ত কখনো কড়া",
    prebuiltVoice: "Charon",
    gender: "male",
    styleDirective: "Middle-aged Bangladeshi father voice shifting from overly polite online fanboy to lonely confession, strict scolding, and embarrassed chuckle",
  },
  {
    speaker: "অতিথি",
    roleTitle: "বিয়েবাড়ির অতিথি",
    voiceDescription: "বিস্মিত ও রসিক",
    prebuiltVoice: "Fenrir",
    gender: "male",
    styleDirective: "Astonished, dryly amused Bangladeshi wedding guest voice",
  },
  {
    speaker: "চাচা",
    roleTitle: "বয়স্ক চাচা",
    voiceDescription: "অবাক ও মজার সুর",
    prebuiltVoice: "Charon",
    gender: "male",
    styleDirective: "Older Bangladeshi uncle voice sounding genuinely stunned and comically concerned",
  },
  {
    speaker: "ভদ্রলোক",
    roleTitle: "নিশুর বাবা",
    voiceDescription: "রাগী থেকে মুহূর্তে নম্র ও ভীত",
    prebuiltVoice: "Charon",
    gender: "male",
    styleDirective: "Dignified Bangladeshi father shifting sharply from confused and furious lion to suddenly nervous and polite kitten",
  },
  {
    speaker: "সাংবাদিক",
    roleTitle: "টিভি সাংবাদিক",
    voiceDescription: "শুরুতে পেশাদার, পরে আতঙ্কিত",
    prebuiltVoice: "Fenrir",
    gender: "male",
    styleDirective: "Bangladeshi TV reporter switching from cheerful professional to panicked pleading",
  },
  {
    speaker: "আব্বা",
    roleTitle: "বাবা",
    voiceDescription: "গম্ভীর কিন্তু আবেগে আপ্লুত",
    prebuiltVoice: "Charon",
    gender: "male",
    styleDirective: "Mature Bangladeshi father voice sounding deeply moved, nostalgic, and hilariously admiring",
  },
  {
    speaker: "পিচ্চি মেয়ে",
    roleTitle: "দুষ্টু শিশু",
    voiceDescription: "চঞ্চল ও অভিযোগী বাচ্চা মেয়ের গলা",
    prebuiltVoice: "Zephyr",
    gender: "female",
    styleDirective: "Mischievous little 4-5 year old Bangladeshi girl voice tattling loudly and innocently",
  },
  {
    speaker: "মেয়ের বাবা",
    roleTitle: "ক্ষিপ্ত বাবা",
    voiceDescription: "দানবাকৃতির ভারী ও রাগী গলা",
    prebuiltVoice: "Charon",
    gender: "male",
    styleDirective: "Booming, intimidating, furious giant Bangladeshi father voice",
  },
  {
    speaker: "প্রেমিকা",
    roleTitle: "নাটুকে প্রেমিকা",
    voiceDescription: "অতি-নাটকীয় সিনেমার নায়িকা গলা",
    prebuiltVoice: "Kore",
    gender: "female",
    styleDirective: "Wildly over-the-top, melodramatic Bangladeshi movie-heroine voice speaking grand theatrical dialogue with utter seriousness",
  },
  {
    speaker: "বর্ণনা",
    roleTitle: "ন্যারেটর",
    voiceDescription: "স্বাভাবিক, প্রাণবন্ত ও রসিক বর্ণনা",
    prebuiltVoice: "Puck",
    gender: "male",
    styleDirective: "Lively, playful Bangladeshi male narrator voice with crisp comedic pacing",
  },
  {
    speaker: "নাবিলা",
    roleTitle: "নাবিলা",
    voiceDescription: "চালাক, চঞ্চল ও রাগী তরুণী",
    prebuiltVoice: "Kore",
    gender: "female",
    styleDirective: "Sharp, witty, fiery young Bangladeshi woman voice shifting from panicked excuse to furious sarcasm and smug revenge",
  },
  {
    speaker: "নাবিলার মা",
    roleTitle: "নাবিলার মা",
    voiceDescription: "আতঙ্কিত ও সন্দিহান মায়ের গলা",
    prebuiltVoice: "Kore",
    gender: "female",
    styleDirective: "Shocked, suspicious, loud Bangladeshi mother voice demanding immediate answers",
  },
  {
    speaker: "নাসির",
    roleTitle: "প্রেমিক নাসির",
    voiceDescription: "নির্লজ্জ, আলসে ও রসিক তরুণ",
    prebuiltVoice: "Fenrir",
    gender: "male",
    styleDirective: "Cheeky, shameless, overly sweet-talking young Bangladeshi boyfriend turning hilariously shocked at the end",
  },
  {
    speaker: "বুয়া",
    roleTitle: "বাসার খালা",
    voiceDescription: "সহজ-সরল, নম্র গলা",
    prebuiltVoice: "Zephyr",
    gender: "female",
    styleDirective: "Simple, polite, helpful Bangladeshi housemaid voice",
  },
  {
    speaker: "কুলসুম",
    roleTitle: "চিঠির লেখিকা",
    voiceDescription: "নরম, আবেগী ও মজার চিঠির সুর",
    prebuiltVoice: "Zephyr",
    gender: "female",
    styleDirective: "Soft, comically earnest and dramatic young Bangladeshi woman reading a love letter",
  },
  {
    speaker: "মেয়ে",
    roleTitle: "রাস্তার তরুণী",
    voiceDescription: "শুরুতে কোমল ও ভীত, পরে ব্যঙ্গাত্মক",
    prebuiltVoice: "Zephyr",
    gender: "female",
    styleDirective: "Young Bangladeshi woman shifting brilliantly from sweet, breathless damsel-in-distress flattery to brazen, mocking pickpocket sarcasm",
  },
];

const HM_STORY_1_DIRECTIONS: ScriptCharacterDirection[] = [
  {
    "speaker": "জামাই",
    "gender": "male",
    "prebuiltVoice": "Puck",
    "direction": "Young, witty, exasperated yet affectionate Bangladeshi male narrator voice with lively comic timing and helpless humor"
  },
  {
    "speaker": "শ্বশুর",
    "gender": "male",
    "prebuiltVoice": "Charon",
    "direction": "Older Bangladeshi father-in-law voice, overly enthusiastic, dramatic, innocent, and proudly emotional online"
  },
  {
    "speaker": "বস",
    "gender": "male",
    "prebuiltVoice": "Charon",
    "direction": "Deep-voiced Bangladeshi boss speaking while laughing uncontrollably with amused disbelief"
  },
  {
    "speaker": "ছেলে",
    "gender": "male",
    "prebuiltVoice": "Fenrir",
    "direction": "Innocent, cheeky young Bangladeshi neighborhood guy delivering deadpan sarcastic humor"
  }
];

const HM_STORY_1_CUES: ScriptCue[] = buildCues(
  "story-hm-facebook-pagol-shoshur",
  "জামাই",
  [
    ["জামাই", "বাসর রাতে ফেসবুকে ঢুকে দেখি, অপরিচিত একটা আইডি থেকে মেসেজ রিকোয়েস্ট এসেছে। লিখেছে…"],
    ["শ্বশুর", "জামাই, প্লিজ এড মি। আই এম ব্লকড।"],
    ["জামাই", "প্রোফাইল চেক করে দেখি আমার শ্বশুর! নতুন শ্বশুর মেসেজ দিয়েছে, তাই রিকোয়েস্ট পাঠালাম। ওমা! দেখি সাথে সাথে একসেপ্ট। একটু পর শ্বশুর মেসেজ দিলো…"],
    ["শ্বশুর", "জামাই, কি করছ?"],
    ["জামাই", "শ্বশুরের মেসেজ পড়ে নিজের মাথার চুল টেনে ছিঁড়তে ইচ্ছে করছিল। আজ তার মেয়ের বাসর রাত, আর উনি এই টাইমে জামাইকে মেসেজ দিয়ে বলে, 'জামাই কি করছ'! মনের দুঃখে চারপাশে বিষের বোতল খুঁজতে লাগলাম। কিন্তু আমার শ্বশুরের কপাল ভালো যে বিষের বোতল সেইদিন পাইনি। নাহলে বাসর রাতেই তার মেয়ে বিধবা হতো।"],
    ["জামাই", "প্রথম দিনেই বুঝে গেছি, এই শ্বশুর নিয়ে আমার কপালে খারাপি আছে। সেই যে বাসর রাত থেকে শুরু, আজ ছয় মাস হচ্ছে, উনার জ্বালায় ফেসবুকে ঢোকাই বন্ধ করে দিয়েছি। কারণ ফেসবুকে ঢুকলেই দেখবো শ্বশুর ছবি আপলোড দিয়েছে। আর সেসব ছবির ক্যাপশন দেখে মনে হয়, ফেসবুকে যদি এক পোস্টে হাজার হাজার হা হা দেওয়ার অপশন থাকতো! কয়েকবার ফেসবুক কর্তৃপক্ষকে ইমেইল করেছি এমন অপশন চালু করার জন্য। কিন্তু উনারা আমার কথা কানেই নেয় না। নাহলে শ্বশুরের পোস্টে হা হা রিয়েক্টের বন্যা বইয়ে দিতাম।"],
    ["জামাই", "আমার শ্বশুর দিনে চার-পাঁচটা পোস্ট দেয় মাত্র। বেশির ভাগ পোস্টে থাকে উনার বিশেষ মুহূর্তে তোলা সেলফি, নয়তো কোনো আবেগময় পোস্ট। সামনে যাকেই পাবেন, উনি তাকে নিয়েই সেলফি তুলে পোস্ট দেন। ক্যাপশনে লিখে দেন…"],
    ["শ্বশুর", "উমুক তুমুকের সাথে বিশেষ মুহূর্তে তোলা সেলফি। বন্ধুরা, কেমন হয়েছে কমেন্টে জানান।"],
    ["জামাই", "একদিন উনার একটা আবেগময় পোস্ট দেখলাম।"],
    ["শ্বশুর", "আজ অনেকদিন পর বৃষ্টিতে ভিজে ছেলেবেলার কথা মনে হয়ে বুকের মধ্যে হাহাকার করে উঠলো।"],
    ["জামাই", "এক ছেলে দেখি সেখানে কমেন্ট দিয়েছে…"],
    ["ছেলে", "আঙ্কেল, এটা মনে হয় আপনার গ্যাস্ট্রিকের ব্যথা।"],
    ["জামাই", "শ্বশুর আব্বা সেখানে কমেন্ট রিপ্লাই দিয়েছে…"],
    ["শ্বশুর", "তুই ফরিদ উদ্দিনের পোলা না? তোর আব্বার কাছে যদি বিচার না দিছি!"],
    ["জামাই", "একটু পর দেখি শ্বশুর আব্বা একটা আইডি লিংক দিয়ে বলে…"],
    ["শ্বশুর", "জামাই, এই আইডির বিরুদ্ধে রিপোর্ট দাও। ছেলেটা আমার পোস্টে উল্টাপাল্টা কমেন্ট করে।"],
    ["জামাই", "চেক করে দেখি, এটা তো ঐ ছেলে, যে আমার শ্বশুরের আবেগময় পোস্টে গ্যাস্ট্রিকের কথা বলেছিল। ছেলেটার প্রতি খুশি হয়ে ওর সব পোস্টে লাভ রিয়েক্ট দিয়ে এসেছি।"],
    ["জামাই", "সেদিন অফিসের একটা মিটিং হচ্ছে। এর মধ্যে দেখি শ্বশুরের ফোন। চুপিচুপি ফোন রিসিভ করে বললাম, 'আব্বা, আমি মিটিংয়ে।' শ্বশুর সাথে সাথে বলল…"],
    ["শ্বশুর", "জামাই, একটা পোস্টে তোমাকে ট্যাগ করেছি। ট্যাগ রিকোয়েস্ট একসেপ্ট করো।"],
    ["জামাই", "আমি আচ্ছা বলে ফেসবুকে ঢুকে ট্যাগ রিকোয়েস্ট একসেপ্ট করে বের হয়ে এলাম। একটু পর দেখি অফিসের বস হাসতে হাসতে তার চেয়ার থেকে উল্টে পড়ে গেলো! সবাই দৌড়ে গেলাম বসকে তুলতে। উনি বাধা দিয়ে বললেন…"],
    ["বস", "দাঁড়াও দাঁড়াও, আগে হেসে নেই। জীবনে ফ্রি-তে এর থেকে ভালো বিনোদন পাবো না!"],
    ["জামাই", "অফিসের সবাই সবার মুখের দিকে তাকিয়ে বসের কথার কারণ খোঁজার চেষ্টা করছি। এর মধ্যে তাঁর হাতের ফোন আমার দিকে ধরে বললেন…"],
    ["বস", "এইটা তোমার শ্বশুর না? বিয়েতে যে দেখলাম!"],
    ["জামাই", "বসের হাত থেকে ফোন নিয়ে দেখি শ্বশুর আব্বা একটা ছবি পোস্ট করেছে। ছবিটায় একটা রকেটের উপর আমার শ্বশুর বসে আছে। ক্যাপশন দিয়েছে…"],
    ["শ্বশুর", "এই অন্যায় অবিচারের দেশে আর থাকবো না। তাই মনের দুঃখে চাঁদে চলে যাচ্ছি।"],
    ["জামাই", "সেইদিন অফিস থেকে বের হয়েই একটা মেয়ের ফেইক আইডি খুলে কয়েকটা সুন্দর ছবি পোস্ট দিয়ে শ্বশুর আব্বাসহ তার পরিচিত সবাইকে ফ্রেন্ড রিকোয়েস্ট পাঠালাম। শ্বশুর আব্বা সাথে সাথে রিকোয়েস্ট একসেপ্ট করে মেসেজ দেওয়া শুরু করলো। কয়েকদিন লাগাতার ফেইক আইডি থেকে মেসেজ দিলাম শ্বশুর আব্বাকে। আমি শ্বশুর আব্বাকে মেসেজ দেই, 'এই, তুমি না অনেক সুন্দর! তোমার ফেসবুকে দেওয়া ছবি দেখলে মনেই হয় না তোমার বয়স বেশি।'"],
    ["জামাই", "শ্বশুর আব্বা আমার এসব মেসেজ দেখে বিভিন্ন স্টাইলে ছবি তুলে আমার ফেইক আইডিতে পাঠায়, সাথে কিসিং স্টিকার সহ। সবকিছুর স্ক্রিনশট নিয়ে সেই ফেইক আইডি থেকে শ্বশুর আব্বাসহ তার পরিচিত সবাইকে ট্যাগ করে পোস্ট দিলাম।"],
    ["জামাই", "একটু পর আমার নিজের অ্যাকাউন্টে ঢুকে দেখি, শ্বশুর আব্বা পোস্ট দিয়েছে…"],
    ["শ্বশুর", "কে যেন আমার আইডি হ্যাক করে এক দ্বীনি বোনকে নানা রকম বাজে মেসেজ দিয়েছে। তাই আমি চাচ্ছি না এই বৃদ্ধ বয়সে আর ফেসবুক চালাই। এইজন্য আমি আর ফেসবুক চালাবো না। আপনারা সবাই ভালো থাকবেন।"],
  ]
);

export const HM_STORY_1: AudioStory = {
  id: "story-hm-facebook-pagol-shoshur",
  title: "ফেসবুক পাগল শ্বশুর",
  author: 'রিফাত আহমেদ',
  subtitle: 'হাওয়াই মিঠাই · হাস্যরসাত্মক অডিও গল্প',
  category: 'drama',
  description: "বাসর রাতে শ্বশুরের ফ্রেন্ড রিকোয়েস্ট থেকে শুরু করে চাঁদে যাওয়ার রকেট পোস্ট—ফেসবুক পাগল শ্বশুরকে নিয়ে এক জামাইয়ের হাস্যরসাত্মক ভোগান্তির গল্প।",
  defaultVoice: 'Puck',
  characterDirections: HM_STORY_1_DIRECTIONS,
  isBuiltIn: true,
  createdAt: "2026-01-07T00:00:00.000Z",
  tracks: [
    {
      id: "story-hm-facebook-pagol-shoshur-ep-01",
      number: 1,
      title: "ফেসবুক পাগল শ্বশুর",
      subtitle: "বাসর রাত ও অফিস মিটিং",
      ambience: "classroom",
      estimatedSeconds: estimateSeconds(HM_STORY_1_CUES),
      cues: HM_STORY_1_CUES,
    },
  ],
};

const HM_STORY_2_DIRECTIONS: ScriptCharacterDirection[] = [
  {
    "speaker": "কথক",
    "gender": "male",
    "prebuiltVoice": "Puck",
    "direction": "Young, funny, self-deprecating Bangladeshi male narrator bursting with sudden comic pride before hilarious shock"
  },
  {
    "speaker": "মেয়ে ১",
    "gender": "female",
    "prebuiltVoice": "Zephyr",
    "direction": "Excited, overly enthusiastic young Bangladeshi female voice acting comically smitten and slightly eccentric"
  },
  {
    "speaker": "মেয়ে ২",
    "gender": "female",
    "prebuiltVoice": "Kore",
    "direction": "Bold, assertive, possessive young Bangladeshi woman voice with comic dramatic intensity"
  },
  {
    "speaker": "মেয়ে ৩",
    "gender": "female",
    "prebuiltVoice": "Zephyr",
    "direction": "Animated, excited young Bangladeshi female voice demanding romance playfully"
  },
  {
    "speaker": "হেলপার",
    "gender": "male",
    "prebuiltVoice": "Charon",
    "direction": "Rough, blunt, loud Bangladeshi bus helper voice shifting from scolding to casually alarming"
  }
];

const HM_STORY_2_CUES: ScriptCue[] = buildCues(
  "story-hm-local-bus",
  "কথক",
  [
    ["কথক", "বাসে উঠে বসতে না বসতেই পাশের সীটের একটা সুন্দরী মেয়ে বলে উঠলো…"],
    ["মেয়ে ১", "ও মাই গড! আপনি এতো সুন্দর কেন?"],
    ["কথক", "আমার গায়ে হাত দিয়ে বলল…"],
    ["মেয়ে ১", "আপনার বডি এতো সুন্দর কেন! নিশ্চয়ই জিম করেন?"],
    ["কথক", "জীবনে আব্বা-আম্মা আমাকে কালাচাঁদ ছাড়া ডাকে নাই। গার্লফ্রেন্ড আদর করে কালু ডাকে। কিন্তু আজ এই বাসে এই মেয়ে আমার মধ্যে এমন কি দেখে সুন্দর বলল বুঝতে পারলাম না। মনে মনে লজ্জা পাচ্ছিলাম। একটু পর মেয়েটা আমার পাশে বসা ছেলেটাকে বলল…"],
    ["মেয়ে ১", "এই যে ভাই, আপনি উঠুন, আমি এই ভাইয়ের পাশে বসতে চাই। আপনি আমার সীটে বসুন।"],
    ["কথক", "দেখলাম ছেলেটা সুড়সুড় করে পাশের সারির মেয়েটার সীটে গিয়ে বসল। মেয়েটা বসল আমার পাশে। খেয়াল করে দেখলাম মেয়েটা বেশ সুন্দর। কয়েকদিন আগে টিভির বিজ্ঞাপন দেখে একটা ফেসওয়াশ কিনেছিলাম। বিজ্ঞাপনে বলা ছিল, এই ফেসওয়াশ চার সপ্তাহ মাখলে ত্বক হবে উজ্জ্বল ও চকচকে। কিন্তু দুই সপ্তাহেই যে কাজে দিবে, এটা ভাবিনি। মেয়েটা এবার বলল…"],
    ["মেয়ে ১", "আপনার গার্লফ্রেন্ড আছে?"],
    ["কথক", "লোকাল বাসে সুন্দরী মেয়ে পাশে বসলে সব ছেলেরাই সিঙ্গেল হয়ে যায়। তাহলে আমি কি দোষ করছি? তাই মেয়েটাকে বললাম, 'জ্বী না, আমি সিঙ্গেল।' মেয়েটা এবার সরাসরি বলল…"],
    ["মেয়ে ১", "প্রেম করবেন আমার সাথে?"],
    ["কথক", "মেয়েটার কথা শুনেই মনের মধ্যে জেমস ভাইয়ের 'ঝাকানাকা দেহ দোলানা' গানটা বেজে উঠলো। সারাজীবন গার্লস স্কুলের পাশে দাঁড়িয়ে থেকে মেয়ে পটাতে পারিনি। যে মেয়েকে প্রেমের প্রস্তাব দিয়েছি, সেই মেয়ে বলেছে আয়নায় নিজের চেহারা দেখতে। এক মেয়ে তো বলেই দিয়েছে, কয়লা আর আমার চেহারার মধ্যে কোনো পার্থক্য নাই, দুইটাই কালা। ইসস, যদি পাশে বসা সুন্দরী মেয়েটার কথাটা ভিডিও করে ওদের দেখাতে পারতাম! মেয়েটাকে উত্তর দিতে যাবো, এর মধ্যে আরেকটা মেয়ে পাশে এসে দাঁড়ালো। দাঁড়িয়ে আমার পাশে বসা মেয়েটিকে বলল…"],
    ["মেয়ে ২", "বাসে বসা সুন্দর ছেলেদের দেখলেই প্রেম করতে ইচ্ছে করে, না? এই ছেলেকে আমার পছন্দ হয়েছে। তুই অন্য কাউকে দেখ।"],
    ["কথক", "দেখলাম আমার পাশে বসা মেয়েটা উঠে চলে গেলো। এবার যে মেয়েটা এলো, সে আরো সুন্দরী দেখতে। আমি তাড়াতাড়ি ফোন বের করে সামনের ক্যামেরায় নিজের চেহারা দেখে নিলাম। সত্যি এটা আমি, নাকি অন্য কেউ! নিজেকে রেস থ্রির সালমান খান মনে হচ্ছিল, শুধু চশমাটাই নাই। বাসায় ভুলে সানগ্লাস ফেলে এসেছি বলে নিজের উপর রাগ হচ্ছিল। নতুন মেয়েটা এবার বলল…"],
    ["মেয়ে ২", "ওয়াও! আপনি আমার দেখা সেরা পুরুষ। প্রেম করবেন আমার সাথে?"],
    ["কথক", "মেয়েটার কথা শুনে বুকের মধ্যে ধপাস ধপাস শুরু হয়ে গেলো। গর্বে বুক ফুলে উঠলো। মনে মনে সেই ফেসওয়াশ কোম্পানিকে অনেক ধন্যবাদ দিলাম। মেয়েটাকে উত্তর দিতে যাবো, এমন সময় দেখি আরো তিনটা মেয়ে এসে আমাদের পাশে দাঁড়িয়েছে। ওরা তিনজন একসাথে বলে উঠলো…"],
    ["মেয়ে ৩", "এই ছেলে, প্রেম করবে আমার সাথে?"],
    ["কথক", "এবার আমার পাশে বসা মেয়েটা উঠে ওদের সাথে মারামারি শুরু করলো। চারজন মেয়ে আমার চার হাত-পা ধরে বাসের মধ্যে টানাটানি শুরু করলো। একজন বলে, 'এই ছেলে আমার', আরেকজন বলে, 'না না, এই ছেলে আমার।' ওদের টানাটানিতে আমার গুলিস্তান থেকে কেনা নতুন শার্ট ছিঁড়ে গেছে। প্যান্ট ছিঁড়ে ছিঁড়ে অবস্থা! নিজেকে সালমান খান ভাবা ছেড়ে টম ক্রুজ ভাবতে শুরু করলাম। আহা! সুন্দরী মেয়েরা আমাকে পাবার জন্য আজ মারামারি করে। এই দিন যে আসবে কল্পনাও করিনি। এর মধ্যে বাসের হেলপার এক লাঠি নিয়ে দৌড়ে এসে বলল…"],
    ["হেলপার", "ঐ তোরা সবাই বস, নাহলে কারেন্টের শক দেবো!"],
    ["কথক", "সাথে সাথে চারটা মেয়ে আমাকে ছেড়ে দিলে আমি গাড়ির মধ্যে ধপাস করে পড়ে গেলাম। হেলপার কাছে এসে বলল…"],
    ["হেলপার", "ঐ মিয়া, আপনি কখন উঠলেন বাসে? ও বুঝছি, সিগারেট কিনতে নামছিলাম, তখনি উঠছেন, তাই না? তাড়াতাড়ি নামেন ভাই, এই বাস পাবনা যাবে। বাসের মধ্যে যারা আছে, তারা সবাই পাগল। ওদের সবাইকে পাবনার মানসিক হাসপাতালে নিয়ে যাচ্ছি।"],
    ["কথক", "হেলপারের কথা শুনে অজ্ঞান হয়ে গেলাম। জ্ঞান ফিরলে দেখি, আমি পাবনার মানসিক হাসপাতালে।"],
  ]
);

export const HM_STORY_2: AudioStory = {
  id: "story-hm-local-bus",
  title: "লোকাল বাস",
  author: 'রিফাত আহমেদ',
  subtitle: 'হাওয়াই মিঠাই · হাস্যরসাত্মক অডিও গল্প',
  category: 'drama',
  description: "এক ফেসওয়াশ মাখার পর লোকাল বাসে হঠাৎ সুন্দরী মেয়েদের প্রেমের প্রস্তাব—আর শেষমেশ অপ্রত্যাশিত এক হাস্যরসাত্মক মোড়।",
  defaultVoice: 'Puck',
  characterDirections: HM_STORY_2_DIRECTIONS,
  isBuiltIn: true,
  createdAt: "2026-01-08T00:00:00.000Z",
  tracks: [
    {
      id: "story-hm-local-bus-ep-01",
      number: 1,
      title: "লোকাল বাস",
      subtitle: "লোকাল বাস",
      ambience: "classroom",
      estimatedSeconds: estimateSeconds(HM_STORY_2_CUES),
      cues: HM_STORY_2_CUES,
    },
  ],
};

const HM_STORY_3_DIRECTIONS: ScriptCharacterDirection[] = [
  {
    "speaker": "কথক",
    "gender": "male",
    "prebuiltVoice": "Puck",
    "direction": "Young Bangladeshi male narrator shifting between nervous embarrassment, heroic love, and energetic local-bus hawker pitch"
  },
  {
    "speaker": "গার্লফ্রেন্ড",
    "gender": "female",
    "prebuiltVoice": "Kore",
    "direction": "Sassy, demanding young Bangladeshi girlfriend switching seamlessly to overly sweet baby-talk and dramatic sympathy"
  },
  {
    "speaker": "সাহেব",
    "gender": "male",
    "prebuiltVoice": "Charon",
    "direction": "Older friendly foreign gentleman speaking Bengali with a warm, distinct foreign accent and delighted admiration"
  },
  {
    "speaker": "এয়ার হোস্টেস",
    "gender": "female",
    "prebuiltVoice": "Zephyr",
    "direction": "Gentle, polite, softly sympathetic female flight attendant voice"
  },
  {
    "speaker": "লোক",
    "gender": "male",
    "prebuiltVoice": "Fenrir",
    "direction": "Casual everyday Bangladeshi man speaking matter-of-factly at a crowded airport"
  }
];

const HM_STORY_3_CUES: ScriptCue[] = buildCues(
  "story-hm-hawker",
  "কথক",
  [
    ["কথক", "প্লেনে উঠেই গার্লফ্রেন্ড বলল…"],
    ["গার্লফ্রেন্ড", "তুমি নাকি আমার জন্য সব করতে পারবা?"],
    ["কথক", "আমি বললাম, 'অবশ্যই।'"],
    ["গার্লফ্রেন্ড", "তাহলে এই প্লেনের মধ্যে হকারি করো দেখি।"],
    ["কথক", "গার্লফ্রেন্ডের কথা শুনে বেলুনের মতো গর্বে যেমন বুক ফুলে উঠেছিল, প্লেনে হকারির কথা শুনে ঠিক সেভাবেই চুপসে গেলাম। জীবনে কেউ শুনেছে প্লেনে হকারি করা যায়? গার্লফ্রেন্ডকে ভাব নিয়ে বললাম, 'ইয়ে মানে, এর থেকে কঠিন কিছু থাকলে বলো। এটা তো খুব সহজ কাজ।'"],
    ["গার্লফ্রেন্ড", "আগে এটাই করে দেখাও। যতো সুন্দর করে করবা, ততোই বাবার সাথে পরিচয় করিয়ে দেওয়ার সময় এগিয়ে আসবে। নাহলে কিন্তু অন্য কাউকে নিয়ে গিয়ে বাবার সাথে পরিচিত করিয়ে দিবো।"],
    ["কথক", "সম্রাট শাহজাহান যদি প্রেমের জন্য তাজমহল বানাতে পারে, আমি প্রেমের জন্য হকারি করলে কি দোষ? এছাড়া গার্লফ্রেন্ড সরাসরি কলিজাতে হাত দিয়েছে। নিজের সম্মান বাঁচাতে সীট থেকে উঠে হকারি করতে যাবো, এমন সময় মনে হলো, ঢাকার বাসে যারা হকারি করে তারা নানা রকম জিনিস বিক্রি করে। কিন্তু এই প্লেনে আমি কি বিক্রি করবো! গার্লফ্রেন্ডকে বললাম, 'ইয়ে মানে, হকারি করতে তো জিনিসপত্র লাগে। আমার কাছে তো কিছুই নেই।' গার্লফ্রেন্ড আমার কথা শুনে ওর হাতের ব্যাগটা থেকে একটা ব্রাশের পাতা বের করে দিলো। গুণে দেখলাম সেখানে বারোটা ব্রাশ। ব্রাশগুলো হাতে নিয়ে উঠে যেই দাঁড়াতে যাবো, ঠিক তখনি গার্লফ্রেন্ড বলল…"],
    ["গার্লফ্রেন্ড", "যদি ঠিকমতো হকারি না করতে পারো, কি হবে বলেছি তো, মনে আছে?"],
    ["কথক", "আমি হকারদের মতো হাতে ব্রাশের পাতা পেঁচিয়ে বললাম, 'হ্যাঁ হ্যাঁ, মনে আছে।' কিছুটা সময় নিয়ে ভাবতে লাগলাম কিভাবে লোকাল বাসে হকাররা হকারি শুরু করে। তারপর ব্রাশগুলো হাতে নিয়ে হকারি শুরু করে দিলাম। 'ডিয়ার ভাই ও বোনেরা, আপনাদের কি দাঁতের সমস্যা? ঠিকমতো দাঁত ব্রাশ করেন না বলে দাঁতে ময়লা জমে গেছে? দাঁতের গোড়ায় পোকা হয়ে দিন দিন দাঁত নষ্ট হয়ে যাচ্ছে? মুখের দুর্গন্ধে চারপাশের মানুষের সাথে ঠিকমতো কথা বলতে পারছেন না? তাহলে এখনই সংগ্রহ করুন বাংলাদেশের নাভানা কোম্পানির এই মূল্যবান ব্রাশ। সকাল বিকাল দু'বার এই ব্রাশ করে দাঁত মাজলে আপনার দাঁত হবে চকচকে ফকফকে!' তারপর ব্রাশের পাতা থেকে একটা ব্রাশ বের করে হাত উঁচু করে সবাইকে দেখিয়ে বললাম, 'দাম মাত্র দশ টাকা, দশ টাকা!' প্লেনের মানুষজন আমার দিকে এলিয়েন দেখার মতন করে তাকিয়ে আছে। গার্লফ্রেন্ডের মুখের দিকে তাকিয়ে দেখি, আমার দিকে রাগান্বিত দৃষ্টিতে তাকিয়ে আছে। গার্লফ্রেন্ডের ভয়ে আবার বলা শুরু করলাম, 'আমার দাদা ছিলেন বিখ্যাত হকার কালু শেখ, তিনি সারাজীবন ট্রেনে হকারি করেছেন। তারপর তার ছেলে লাল শেখ ছিল আমার বাবা। উনি সারাজীবন বাসে হকারি করছে। আমি লাল শেখের ছেলে ধলা শেখ, তাই প্লেনে হকারি করি।' দেখি পিছন থেকে একটা বয়স্ক মহিলা আমাকে ডাকছে। কাছে যাবার সাথে সাথে উনি আমাকে দশ টাকা দিয়ে হাতের ব্রাশটা নিয়ে নিলো। তারপর এক বয়স্ক সাদা লোক আমাকে ডাকলো। উনার কাছে এগিয়ে যেতেই উনি বললো…"],
    ["সাহেব", "হ্যালো মিস্টার ঢলা শেইখ!"],
    ["কথক", "আমি বললাম, 'ইয়েস স্যার।'"],
    ["সাহেব", "টোমার আইডিয়া আমার খুব পছন্দ হইয়াছে। টুমি একমাত্র হকার যে প্লেন হকারি সূচনা করিয়াছ। যদি নোবেল কমিটি এইরকম মানব সেবায় নোবেল দিতো, টাহলে আমি টোমার নামে ওদের কাচে সুপারিশ করটাম।"],
    ["কথক", "আমি খুশিতে বললাম, 'থ্যাংকইউ স্যার।'"],
    ["সাহেব", "আমাখে দুইটা নাভানা কোম্পানির ব্রাশ দেও।"],
    ["কথক", "সাথে সাথে ব্রাশের পাতা থেকে দুইটা ব্রাশ খুলে উনার হাতে দিয়ে দিলাম। এর মধ্যে দেখি দুইজন এয়ার হোস্টেস আমার দিকে দৌড়ে আসছে। ভয়ে কলিজা শুকিয়ে গেলো। আল্লাহ! আজ নিশ্চিত ওরা আমাকে প্লেন থেকে নিচে ফেলে দিবে। ঠিক তখুনি হঠাৎ করে আমার গার্লফ্রেন্ড এগিয়ে এসে ছোট বাচ্চার মতো করে আমাকে বলল…"],
    ["গার্লফ্রেন্ড", "লক্ষ্মী সোনা, এমন করে না, চলো চলো সীটে বসো। মানুষ খারাপ বলবে বাবু।"],
    ["কথক", "গার্লফ্রেন্ডের এতো সুন্দর ব্যবহার দেখে অবাক হয়ে গেলাম। কিন্তু সেই অবাক আর বেশিক্ষণ থাকলো না, যখন সে প্লেনের সবাইকে উদ্দেশ্য করে ইংরেজিতে বলল…"],
    ["গার্লফ্রেন্ড", "আপনারা সবাই ক্ষমার দৃষ্টিতে দেখবেন। আমার স্বামী একজন মানসিক রোগী। উন্নত চিকিৎসার জন্য ওকে আমেরিকা নিয়ে যাচ্ছি।"],
    ["কথক", "এবার দেখি প্লেনের সবাই আমার দিকে মায়ার দৃষ্টিতে তাকিয়ে আছে। এয়ার হোস্টেসগুলার মুখও দেখার মতন ছিল। একজন এয়ার হোস্টেস এগিয়ে এসে আমার হাতে একটা ললিপপ দিয়ে বলল…"],
    ["এয়ার হোস্টেস", "এটা খাও, অনেক মিষ্টি।"],
    ["কথক", "তারপর প্লেনে আমার আর কোনো সমস্যা হয়নি। গার্লফ্রেন্ডও খুশি, আমিও খুশি। কিন্তু বাংলাদেশে ফিরবার পর এয়ারপোর্টে বিশাল ভিড় দেখে ভয় পেয়ে গেলাম। পাশের একজনকে বললাম, 'ভাই, এতো ভিড় কিসের?' লোকটি বলল…"],
    ["লোক", "বাংলাদেশের প্রধানমন্ত্রী নাকি কোন দেশ থেকে বাংলাদেশে এসেছে, তাই এতো ভিড়।"],
    ["কথক", "আমি নিজের মতো একা একা হেঁটে যেই না এয়ারপোর্ট থেকে বের হচ্ছি, দেখি সবার হাতে আমার ছবি। কেউ কেউ আমার ছবিতে মালা দিয়েছে। কেউ কেউ আমার ছবির নিচে লেখেছে, 'দেশের গর্ব, জাতির গর্ব মিস্টার ধলা হকার।' চোরের মতো এয়ারপোর্ট থেকে পালিয়ে বাসায় এসে শুনি, কোন হারামজাদা যেন আমার প্লেনে হকারির ভিডিও নেটে ছেড়ে দিয়েছে। তাই বাংলাদেশের হকাররা আমাকে স্বাগতম জানাতে এয়ারপোর্ট গিয়েছিল।"],
  ]
);

export const HM_STORY_3: AudioStory = {
  id: "story-hm-hawker",
  title: "হকার",
  author: 'রিফাত আহমেদ',
  subtitle: 'হাওয়াই মিঠাই · হাস্যরসাত্মক অডিও গল্প',
  category: 'drama',
  description: "গার্লফ্রেন্ডের অদ্ভুত চ্যালেঞ্জে প্লেনের ভেতরে দাঁতের ব্রাশ হকারি—আর দেশে ফিরে এয়ারপোর্টে অবিশ্বাস্য সংবর্ধনা!",
  defaultVoice: 'Puck',
  characterDirections: HM_STORY_3_DIRECTIONS,
  isBuiltIn: true,
  createdAt: "2026-01-09T00:00:00.000Z",
  tracks: [
    {
      id: "story-hm-hawker-ep-01",
      number: 1,
      title: "হকার",
      subtitle: "বিমান ও এয়ারপোর্ট",
      ambience: "classroom",
      estimatedSeconds: estimateSeconds(HM_STORY_3_CUES),
      cues: HM_STORY_3_CUES,
    },
  ],
};

const HM_STORY_4_DIRECTIONS: ScriptCharacterDirection[] = [
  {
    "speaker": "কথক",
    "gender": "male",
    "prebuiltVoice": "Puck",
    "direction": "Clever, amused, slightly mischievous young Bangladeshi male narrator enjoying turning the tables on his strict father"
  },
  {
    "speaker": "আব্বু",
    "gender": "male",
    "prebuiltVoice": "Charon",
    "direction": "Middle-aged Bangladeshi father voice shifting from overly polite online fanboy to lonely confession, strict scolding, and embarrassed chuckle"
  }
];

const HM_STORY_4_CUES: ScriptCue[] = buildCues(
  "story-hm-blackmail",
  "কথক",
  [
    ["কথক", "ফেসবুকে আব্বুর কমেন্ট দেখে চমকে উঠলাম। একটা গ্রুপে লেখা দিয়েছি। সেখানে আব্বু কমেন্ট করেছে…"],
    ["আব্বু", "ভালো লিখেছেন ভাই।"],
    ["কথক", "শেষমেশ নিজের ছেলেকে ভাই বানিয়ে দিয়েছে! আমিও সেখানে কমেন্ট রিপ্লাই দিলাম, 'থ্যাংকস।' সাথে সাথে আব্বু কমেন্ট রিপ্লাই দিলো…"],
    ["আব্বু", "ভাই, আপনার লেখা পড়ে ভক্ত হয়ে গেছি। আপনাকে ফ্রেন্ড রিকোয়েস্ট পাঠিয়েছি, আশা করি আপনার লিস্টে জায়গা হবে।"],
    ["কথক", "চেক করে দেখলাম আব্দুর রাজ্জাক নামে আব্বুর আইডি থেকে রিকোয়েস্ট এসেছে। প্রোফাইলে আমার ছোট ভাইয়ের ছবি দেওয়া। কি করবো ভাবছিলাম। ভেবে দেখলাম, যেহেতু আমি ফেসবুকে ছদ্মনাম ব্যবহার করি আর প্রোফাইলে আমার কোনো ছবি দেওয়া নাই, তাহলে রিকোয়েস্ট একসেপ্ট করতে সমস্যা নেই। আফটার অল, যে আব্বু সারাদিন আমাকে ঝাড়ির উপর রাখে, সে ফেসবুকে আমার ফ্যান! ভেবেই মনের মধ্যে একটা আনন্দ চলে এলো। একসেপ্ট করে দিলাম। সাথে সাথে দেখি আব্বু আমার প্রোফাইলে কাঁপাকাঁপি শুরু করে দিলো। লাইক আর কমেন্টের ঝড়ে ফোনের নোটিফিকেশন তুফানের মতন আসতে লাগলো। ফোন হ্যাং হয়ে গেলো। মনে হচ্ছিল পাশের রুমে গিয়ে বলি, 'আব্বু, তোমার পা ধরি, এবার থামো। যে একটা নষ্ট ফোন চালাই, তার উপর তোমার এই নোটিফিকেশনের অত্যাচার থামাও।' অনেকক্ষণ পর আব্বু থামলেন। রাত ১১ টার দিকে আব্বু মেসেজ দিলেন…"],
    ["আব্বু", "ভাই, তুমি মনে হয় আমার ছোট হবে। আমার বয়স আটচল্লিশ চলে। আমার দুইটা ছেলে, একটা মেয়ে আছে। আমি তোমাকে তুমি করেই বলি?"],
    ["কথক", "আমি রিপ্লাই দিলাম, 'ঠিক আছে, সমস্যা নেই।'"],
    ["আব্বু", "কাল কখন গল্প পোস্ট দিবা?"],
    ["কথক", "আমি রিপ্লাই দিলাম, 'সকাল ১০ টার দিকে।' পরেরদিন একটা গল্প লিখলাম, যেখানে একজন বয়স্ক লোক স্ত্রী, বাচ্চাকাচ্চা থাকার পরেও একজন মহিলার সাথে প্রেম করে। কিন্তু তার স্ত্রী ও বাচ্চাকাচ্চা প্রেমের ব্যাপারে জানতে পারলে বয়স্ক লোকটি বলে, তার একাকিত্ব কাটানোর জন্য প্রেম করে, এছাড়া কিছু না। আব্বু গল্পটি পড়ে আমাকে মেসেজ দেয়…"],
    ["আব্বু", "ভাই, তুমি ঠিক আমার জীবনের গল্প লিখেছ ভাই। আমিও প্রচণ্ড একাকিত্বে ভুগি। আমিও প্রেম করতে চাই ভাই। তোমাকে অসংখ্য ধন্যবাদ এমন একটা গল্প লিখবার জন্য।"],
    ["কথক", "আব্বুর মেসেজ দেখে আমি টাস্কি! কয় কি এইসব! দাঁড়াও, আম্মুকে যদি না বলি। কিন্তু আম্মুকে বললে সব মজা এখানেই মাটি হয়ে যাবে। তাই আব্বুকে রিপ্লাই দিলাম, 'ধন্যবাদ, শুনে খুব ভালো লাগলো যে আমার গল্পগুলো আপনার ভালো লাগে।'"],
    ["আব্বু", "কাল কখন গল্প পোস্ট দিবা?"],
    ["কথক", "আমি রিপ্লাই দিলাম, 'বিকাল ৪ টার দিকে।' পরেরদিন এমন একটা গল্প লিখলাম, যেখানে বাবা ছেলেমেয়েদের সাথে ঠিকমতো কথা বলে না। তাদের চাহিদার কথা মাথায় রাখে না। ফলে পিতার সাথে তার ছেলেমেয়ের দূরত্ব বেড়ে যায়। পিতার দোষেই এমন হয়। সেটাই ছিল গল্পের বিষয়। আব্বুর মেসেজের অপেক্ষা করতে লাগলাম। কিন্তু আব্বুর কোনো মেসেজ আর আসে না। চেক করে দেখলাম আব্বু অনলাইনে এক্টিভ আছে কিনা। দেখি, হ্যাঁ, আব্বু এক্টিভ। তাই আমি মেসেজ দিলাম, 'আজকের গল্পটা কেমন লাগলো?' আব্বু একটা লাইক ইমো দিয়ে অফলাইন হয়ে গেলো। পরেরদিন বিকালবেলা ঘুমিয়ে আছি। এমন সময় আব্বু এসে ডাকছে। উঠে বসলাম বিছানায়। আব্বু আমার হাতে একটা প্যাকেট দিয়ে বলল…"],
    ["আব্বু", "এটা তোর জন্য। অনেকদিন থেকেই চাচ্ছিলি। দিবো দিবো করে দেওয়াই হয়নি।"],
    ["কথক", "প্যাকেট খুলে দেখি নতুন ফোন! আমার আনন্দ দেখে কে! আব্বুকে বললাম, 'এসো ছবি তুলি।' আব্বুর সাথে একটা সেলফি তুললাম। আব্বু চলে গেলে সাথে সাথে সেটা প্রোফাইল পিক করে দিলাম। একটু পর আব্বু এসে বলে…"],
    ["আব্বু", "হারামজাদা, তুই সেই 'দুরন্ত মুসাফির' আইডি চালাস? আমার কাছে এইভাবে ব্ল্যাকমেইল করে ফোন নিলি! তোর আম্মুরে যদি বিচার না দিছি!"],
    ["কথক", "আমিও আব্বুকে বললাম, 'তুমিও যে এই বয়সে অন্য মেয়ের সাথে প্রেম করতে চাও, সেইটার স্ক্রিনশটও আমার নেওয়া আছে। আমিও আম্মুকে দেখাবো।' আব্বু আমার কথা শুনে হেসে বলে…"],
    ["আব্বু", "তোর ফোন থেকে ছবিটা আমাকে পার করে দে। আমার প্রোফাইল পিক দিবো।"],
  ]
);

export const HM_STORY_4: AudioStory = {
  id: "story-hm-blackmail",
  title: "ব্ল্যাকমেইল",
  author: 'রিফাত আহমেদ',
  subtitle: 'হাওয়াই মিঠাই · হাস্যরসাত্মক অডিও গল্প',
  category: 'drama',
  description: "ফেসবুকে ছদ্মনামের ছেলের লেখার ভক্ত হয়ে আব্বু যখন মনের গোপন কথা বলে ফেলেন—তারপর এক দারুণ মিষ্টি-হাসির ব্ল্যাকমেইল!",
  defaultVoice: 'Puck',
  characterDirections: HM_STORY_4_DIRECTIONS,
  isBuiltIn: true,
  createdAt: "2026-01-10T00:00:00.000Z",
  tracks: [
    {
      id: "story-hm-blackmail-ep-01",
      number: 1,
      title: "ব্ল্যাকমেইল",
      subtitle: "ফেসবুক ও বাসা",
      ambience: "classroom",
      estimatedSeconds: estimateSeconds(HM_STORY_4_CUES),
      cues: HM_STORY_4_CUES,
    },
  ],
};

const HM_STORY_5_DIRECTIONS: ScriptCharacterDirection[] = [
  {
    "speaker": "কথক",
    "gender": "male",
    "prebuiltVoice": "Puck",
    "direction": "Hilarious, shamelessly confident, dramatic young Bangladeshi male narrator with mischievous comic flair"
  },
  {
    "speaker": "অতিথি",
    "gender": "male",
    "prebuiltVoice": "Fenrir",
    "direction": "Astonished, dryly amused Bangladeshi wedding guest voice"
  },
  {
    "speaker": "চাচা",
    "gender": "male",
    "prebuiltVoice": "Charon",
    "direction": "Older Bangladeshi uncle voice sounding genuinely stunned and comically concerned"
  },
  {
    "speaker": "ভদ্রলোক",
    "gender": "male",
    "prebuiltVoice": "Charon",
    "direction": "Dignified Bangladeshi father shifting sharply from confused and furious lion to suddenly nervous and polite kitten"
  }
];

const HM_STORY_5_CUES: ScriptCue[] = buildCues(
  "story-hm-nimontron",
  "কথক",
  [
    ["কথক", "প্রেমিকার বিয়ের দাওয়াত পেয়েছি। বউভাতে বেশি করে খাবো বলে টানা তিনদিন না খেয়ে ছিলাম। কারণ প্রেমিক হিসাবে আমার একটা কর্তব্য আছে না! বিয়ে বাড়িতে বেশি বেশি খাওয়ার। না হলে প্রেমিক সমাজ আমাকে মেনে নিবে? দাওয়াত হচ্ছে গিয়ে ছোটখাটো ব্যাপার। আর ছোটবেলা থেকেই আমি একটু দাওয়াত পাগলা। স্কুল কলেজ থেকে এসেই আম্মুর কাছে শুনতাম, কেউ দাওয়াত দিয়েছে কিনা। যখন আম্মু বলতো, 'হ্যাঁ, পাশের বাড়ির উমুকের বিয়েতে দাওয়াত দিয়েছে', তখন আমার আনন্দ দেখে কে! খুশিতে আমি লুঙ্গি পরে 'আমার প্রিয় লুঙ্গি ড্যান্স' দিতাম। নিশু আমার গার্লফ্রেন্ড ছিল। উঁহু, ছোটখাটো গার্লফ্রেন্ড না। আব্বার পকেট মেরে কতো টাকা যে নিশুকে খাইয়েছি আর ওর মোবাইলে লোড দিয়েছি, তার হিসাব নেই। একদিন পকেট মারতে যখন আব্বার কাছে হাতেনাতে ধরা খেলাম, আব্বার মাইরের ঠেলায় লুঙ্গি খুলে দৌড় দিছিলাম। সেই নিশু আমার লুঙ্গি হারানোর ব্যথা না বুঝে অন্য কাউকে বিয়ে করে নিচ্ছে। ভাবলেই বুকের মধ্যে কেমন জানি হা হা করে ওঠে! নিশুর বিয়েতে কি দিবো, সেটা নিয়ে কয়েকদিন থেকেই ভাবছিলাম। এমন কিছু দিতে হবে, যেন প্রাক্তন প্রেমিককেও চিরদিন মনে রাখে। শেষমেশ মনে হলো, হ্যান্ড মাইক দিলে কেমন হবে? আজকাল হ্যান্ড মাইক খুব উপকার করে। বউভাতে আমার খাওয়া দেখে আশেপাশে থেকে মানুষজন তাকিয়ে আছে। একজন তো ওয়েটারকে বলেই দিলো…"],
    ["অতিথি", "আমাকে আগে খাবার না দিয়ে উনাকে খাবার দিন।"],
    ["কথক", "পাশের চাচা আমাকে দেখে বলল…"],
    ["চাচা", "বাবা, তুমি কোনো দুর্ভিক্ষ থেকে উঠে এসেছ? আমার প্লেটের খাবারটুকু কি দিবো?"],
    ["কথক", "চাচাকে ভদ্রতা দেখিয়ে বললাম, 'না, না, চাচা। থাক, লাগবে না। ওটুকু দিয়ে আমার কিছু হবে না।' অবশেষে পাঁচ প্লেট মোরগ পোলাও, চারটে মুরগির ডিম, পাঁচটা ভাজা মাছ, আর দই-মিষ্টি খেয়ে তবে উঠলাম। তারপর নিশুর জন্য কেনা হ্যান্ড মাইক নিয়ে চলে গেলাম নিশুর বাবাকে খুঁজতে। অনেকক্ষণ খোঁজার পর ভদ্রলোককে পেলাম। সালাম দিয়ে বললাম, 'আমাকে এবার আমার টাকাটা বুঝিয়ে দিন আব্বাজান।' ভদ্রলোক আমার কথা শুনে অবাক হয়ে গেলেন…"],
    ["ভদ্রলোক", "আপনাকে ঠিক আমি চিনি না। আর আপনি আমার কাছে কিসের টাকা পান?"],
    ["কথক", "আমি বললাম, 'আপনার মেয়ের সাথে প্রেম করে আট মাস নিয়মিতভাবে আব্বার টাকা চুরি করে আপনার মেয়ের পিছনে নষ্ট করেছি। কাল রাতে নিউটনের ক্যালকুলাসের সাহায্য নিয়ে হিসাব করে দেখেছি, সেই টাকার পরিমাণ এগারো হাজার তিনশো আট টাকা। আপনি তো আপনার মেয়েকে আমার সাথে বিয়ে দিলেন না। তাহলে মিছেমিছি আমার আব্বার এতো টাকা নষ্ট করে কি লাভ, বলুন?' ভদ্রলোক আমার কথা শুনে পুরাই টাস্কিত। খুব রাগ নিয়ে বললেন…"],
    ["ভদ্রলোক", "তোমার সাহস দেখে তো অবাক হয়ে যাচ্ছি। এতো বড় সাহস তোমার? আমার বাড়িতে এসে আমার কাছে টাকা চাও?"],
    ["কথক", "আমি বললাম, 'এই যে দেখছেন, এটা কি? হ্যান্ড মাইক! আমার টাকা না দিলে এটা দিয়ে আমি মাইকিং করে এখানকার সবাইকে বলে দিবো যে আপনার মেয়ে আমার প্রেমিকা ছিল। আব্বার টাকা নষ্ট করেছি।' এইবার ভদ্রলোক রাগী সিংহ থেকে এক্কেবারে বাচ্চা বিড়ালের মতো হয়ে গিয়ে বলল…"],
    ["ভদ্রলোক", "বাবা, তোমার বিকাশ নাম্বার আছে?"],
    ["কথক", "আমি বললাম, 'আছে আব্বাজান।'"],
    ["ভদ্রলোক", "টাকাটা আমি বিকাশে দেই?"],
    ["কথক", "আমি বললাম, 'ঠিক আছে, কিন্তু বিকাশের খরচটা দিয়ে দিয়েন। আর বউভাতে একটু বেশিই খেয়ে ফেলেছি। যদি কিছু মনে না করেন, তাহলে একটা কোক খাওয়ার টাকা হবে আপনার পকেটে?' বিকাশ আর কোকের টাকা নিয়ে আসার সময় ভদ্রলোককে বলে আসলাম, 'এই হ্যান্ড মাইকটা কিনেছিলাম আপনার মেয়ের বিয়েতে দিবো বলে। যদি কিছু মনে না করেন, তাহলে এটা আপনার মেয়েকে দিয়ে দিবেন।'"],
  ]
);

export const HM_STORY_5: AudioStory = {
  id: "story-hm-nimontron",
  title: "নিমন্ত্রণ",
  author: 'রিফাত আহমেদ',
  subtitle: 'হাওয়াই মিঠাই · হাস্যরসাত্মক অডিও গল্প',
  category: 'drama',
  description: "প্রাক্তন প্রেমিকার বউভাতে তিন দিন না খেয়ে হাজির হওয়া এক প্রেমিক আর তার অভিনব হ্যান্ড মাইক উপহার!",
  defaultVoice: 'Puck',
  characterDirections: HM_STORY_5_DIRECTIONS,
  isBuiltIn: true,
  createdAt: "2026-01-11T00:00:00.000Z",
  tracks: [
    {
      id: "story-hm-nimontron-ep-01",
      number: 1,
      title: "নিমন্ত্রণ",
      subtitle: "বউভাত অনুষ্ঠান",
      ambience: "classroom",
      estimatedSeconds: estimateSeconds(HM_STORY_5_CUES),
      cues: HM_STORY_5_CUES,
    },
  ],
};

const HM_STORY_6_DIRECTIONS: ScriptCharacterDirection[] = [
  {
    "speaker": "কথক",
    "gender": "male",
    "prebuiltVoice": "Puck",
    "direction": "Passionate, melodramatic, hilariously outraged young Bangladeshi male delivering a mock-political live TV rant"
  },
  {
    "speaker": "সাংবাদিক",
    "gender": "male",
    "prebuiltVoice": "Fenrir",
    "direction": "Bangladeshi TV reporter switching from cheerful professional to panicked pleading"
  },
  {
    "speaker": "আব্বা",
    "gender": "male",
    "prebuiltVoice": "Charon",
    "direction": "Mature Bangladeshi father voice sounding deeply moved, nostalgic, and hilariously admiring"
  }
];

const HM_STORY_6_CUES: ScriptCue[] = buildCues(
  "story-hm-abeg-again",
  "কথক",
  [
    ["কথক", "গার্লফ্রেন্ডকে নিয়ে ঈদ মার্কেট করছি, এমন সময় এক সাংবাদিক সামনে দাঁড়িয়ে প্রশ্ন করলো…"],
    ["সাংবাদিক", "ভাবীকে নিয়ে ঈদ কেনাকাটা কেমন চলছে?"],
    ["কথক", "সাংবাদিককে বললাম, 'ভাবী হইলে কবে তালাক দিতাম!' সাংবাদিক আমার উত্তর শুনে মুখের কাছ থেকে মাউথপিস সরিয়ে নিবে, এমন সময় নিজেই উনার হাত থেকে মাউথপিস কেড়ে নিয়ে বলা শুরু করলাম, 'ডিয়ার দেশবাসী ভাই ও বোনেরা, গার্লফ্রেন্ড পালা আর হাতি পালা সমান কথা। এই ঈদে আব্বার হাত-পা ধরে পাঁচ হাজার নিয়েছিলাম নিজের মার্কেট করবো বলে। কিন্তু গার্লফ্রেন্ডকে কিনে দিতেই চার হাজার টাকা শেষ।' পায়ের ছেঁড়া স্যান্ডেল খুলে ক্যামেরার সামনে গিয়ে ধরে বললাম, 'এই যে দেখুন আমার স্যান্ডেলের অবস্থা। প্রত্যেকদিন ছিঁড়ে গেলে মুচির কাছে যাই সেলাই করতে। কালকে রাগ করে মুচি বলেই দিয়েছে, ভাই, দয়া করে তুই আমার স্যান্ডেলটা নিয়ে যা, তাও আর এই স্যান্ডেল আনিস না।' গায়ে দেওয়া শার্টের কিছু অংশ উপরের দিকে তুলে ক্যামেরার সামনে ধরে বললাম, 'এই দেখুন, বেল্টের জায়গাতে রশি দিয়ে বেঁধেছি। অনেকদিন আগেই প্যান্টের বেল্ট ছিঁড়ে গেছে। ভেবেছিলাম এবার ঈদে একটা বেল্ট কিনবো। কিন্তু গার্লফ্রেন্ডকে দিতে দিতে টাকাই শেষ। দোকানদারগুলোর কথা আর কি বলবো। মেয়ে মানুষ নিয়ে দোকানে ঢুকলেই বিশ টাকা দামের জিনিস দুইশত টাকা হয়ে যায়। আরে ভাই, বাংলাদেশে তিনশো টাকার এনার্জি বাল্ব যদি দুইশ টাকা ছাড়ে দিতে পারে কোম্পানির প্রচারের জন্য, তাহলে তোরা কেনো এই গরীব দেশের অভাগা প্রেমিকদের জন্য ছাড় দিবি না? এই দেশে কি বিচার নাই? আপনারা ভাবছেন আমার গার্লফ্রেন্ড আমাকে কিছু দেয়নি? হ্যাঁ, দিয়েছে। এই যে শাহ্ আমানতের লুঙ্গি আর ছয় হাতের গামছা। গার্লফ্রেন্ড কিনে দেওয়ার সময় কি বলেছে জানেন? গরমের এই সময় বাতাসের প্রবাহ ভালো চলাচল করার জন্য নাকি তার এই ব্যতিক্রমধর্মী উপহার। সাথে আরো বলেছে, ওর যদি ক্ষমতা থাকতো, তাহলে বাংলাদেশের সব প্রেমিকাকে বলে দিতো ঈদ উপলক্ষে তাদের প্রেমিককে লুঙ্গি উপহার দিতে।' আরো কিছু বলতে যাবো, এমন সময় সেই সাংবাদিক আমার পা ধরে বলল…"],
    ["সাংবাদিক", "ভাই, আপনার দোহাই লাগে ভাই, এই ঈদে আমার চাকরিটা খাইয়েন না। যা বলার ইতিমধ্যে লাইভে বলে ফেলেছেন।"],
    ["কথক", "সাংবাদিকের কথা শুনে কলিজা শুকিয়ে গেলো। আব্বা সারাদিন টিভি দেখে। যদি কোনোভাবে এই সংবাদ দেখে ফেলে, তাহলে ঈদ এবার পিঠের উপরে উঠবে। এর মধ্যে দেখি পকেটে ফোন বেজে উঠলো। বের করে দেখি আব্বার ফোন। ভয়ে শরীর কাঁপতে লাগলো। পাশে তাকিয়ে দেখি গার্লফ্রেন্ডও দৌড় দিছে। ফোন রিসিভ না করে রেখে দিলাম। একটু পর দেখি আব্বা মেসেজ দিয়েছে…"],
    ["আব্বা", "বাবা, আজকে মুখ ফুটে যে সত্য কথা বলেছিস, এটা লক্ষ প্রেমিকের মনের কথা। রবীন্দ্রনাথ বেঁচে থাকলে নির্ঘাত তোকে নিয়ে কবিতা লিখতো। মন খারাপ করিস না উনি বেঁচে নেই বলে। তোর মতন সাহস আজ থেকে বিশ বছর আগে আমার থাকলে প্রত্যেকদিন তোর মায়ের ঝাড়ি খেতে হতো না। যাই হোক বাবা, আবেগে অনেক কিছুই বলে ফেলেছি, তাড়াতাড়ি বাড়ি আয়।"],
  ]
);

export const HM_STORY_6: AudioStory = {
  id: "story-hm-abeg-again",
  title: "আবেগ এগেইন",
  author: 'রিফাত আহমেদ',
  subtitle: 'হাওয়াই মিঠাই · হাস্যরসাত্মক অডিও গল্প',
  category: 'drama',
  description: "ঈদ মার্কেটে সাংবাদিকের মাইক কেড়ে নিয়ে লাইভ টিভিতে প্রেমিকদের দুঃখের মহাকাব্য—আর আব্বার অপ্রত্যাশিত মেসেজ!",
  defaultVoice: 'Puck',
  characterDirections: HM_STORY_6_DIRECTIONS,
  isBuiltIn: true,
  createdAt: "2026-01-12T00:00:00.000Z",
  tracks: [
    {
      id: "story-hm-abeg-again-ep-01",
      number: 1,
      title: "আবেগ এগেইন",
      subtitle: "ঈদ মার্কেট ও টিভি লাইভ",
      ambience: "classroom",
      estimatedSeconds: estimateSeconds(HM_STORY_6_CUES),
      cues: HM_STORY_6_CUES,
    },
  ],
};

const HM_STORY_7_DIRECTIONS: ScriptCharacterDirection[] = [
  {
    "speaker": "কথক",
    "gender": "male",
    "prebuiltVoice": "Puck",
    "direction": "Young Bangladeshi male narrator frantic with panic, panting mid-chase, and utterly defeated by his theatrical girlfriend"
  },
  {
    "speaker": "পিচ্চি মেয়ে",
    "gender": "female",
    "prebuiltVoice": "Zephyr",
    "direction": "Mischievous little 4-5 year old Bangladeshi girl voice tattling loudly and innocently"
  },
  {
    "speaker": "মেয়ের বাবা",
    "gender": "male",
    "prebuiltVoice": "Charon",
    "direction": "Booming, intimidating, furious giant Bangladeshi father voice"
  },
  {
    "speaker": "প্রেমিকা",
    "gender": "female",
    "prebuiltVoice": "Kore",
    "direction": "Wildly over-the-top, melodramatic Bangladeshi movie-heroine voice speaking grand theatrical dialogue with utter seriousness"
  }
];

const HM_STORY_7_CUES: ScriptCue[] = buildCues(
  "story-hm-dustami",
  "কথক",
  [
    ["পিচ্চি মেয়ে", "বাবা বাবা, দেখো, ছেলেটা আমাকে চোখ মারছে।"],
    ["মেয়ের বাবা", "কোন ছেলে মা? কোথায় সেই হারামজাদা?"],
    ["কথক", "মেয়েটা ওর হাতের আঙ্গুল আমার দিকে করার সাথে সাথে আমার কলিজা শুকিয়ে গেলো। দেখি পাশে দাঁড়িয়ে থাকা ওর বাবা আমার দিকে কটমট দৃষ্টিতে তাকিয়ে আছে। বডি দেখলে মনে হয় ছোটখাটো একটা দানব। প্রেমিকার সাথে দেখা করবো বলে মার্কেটে দাঁড়িয়ে আছি। ঐ ৪-৫ বছরের পিচ্চি মেয়েটাই আমাকে প্রথমে চোখ মেরেছে। প্রথম কয়েকবার পিচ্চিটা মারার পর আমিও দুষ্টামি করে একটা চোখ মেরেছি দেখে সাথে সাথে ওর আব্বুর কাছে বিচার দিয়েছে। মেয়েটার বাবাকে আমার দিকে এগিয়ে আসতে দেখে দিলাম এক দৌড়। দেখি আমার পিছু পিছু মেয়েটার বাবাও ছুটে আসছে। এটা দেখার পর আরো জোরে দৌড় দিলাম। কিন্তু যতোই দৌড়াতে যাই, ততোই প্যান্ট নিচের দিকে নেমে যায়। দুই হাত দিয়ে কোমরের দুই পাশের প্যান্ট ধরে আছি আর মার্কেটের মধ্যে দিয়ে দৌড়াচ্ছি। মনে মনে নিজের বাপের উপর রেগে গেলাম। প্রত্যেকবার প্যান্ট কিনে দেওয়ার সময় এমন ঢিলেঢালা প্যান্ট কিনে দেয়। যার জন্য আমার এই দশা। এখন দৌড়াতে গিয়ে যদি প্যান্ট খুলে যায়, তাহলে ইজ্জতের ফালুদা হয়ে যাবে। হঠাৎ বাসার লুঙ্গিটাকে খুব মিস করতে লাগলাম। লুঙ্গি পরে দৌড়ানোর মজাই আলাদা। বাতাসের প্রবাহ খুব কাজে দেয়। হঠাৎ সামনে প্রেমিকাকে দেখে কলিজা আরো শুকিয়ে গেলো। আমাকে দৌড়াতে দেখে ও টাইটানিক সিনেমার মতন দুই হাত মেলে দাঁড়িয়ে রইলো। আমার প্রেমিকা অভিনয় শিখবে বলে কয়েকদিন আগে একটা কোচিংয়ে ভর্তি হয়েছে। কোচিং করার পর থেকে ও আমার সাথে এমনভাবে কথা বলে যে বুঝতেই পারি না, ও আমার প্রেমিকা, না ছবির নায়িকা। ওর কাছে পৌঁছেই বললাম, 'চলো, এখান থেকে পালাই, নাহলে মাইর একটাও মাটিতে পড়বে না।'"],
    ["প্রেমিকা", "না না না, এ হতে পারে না। তোমার সাথে প্রেম করবো বলে আমি সাত সমুদ্র তেরো নদী পার হয়ে তোমার কাছে ছুটে এসেছি। আর তুমি কিনা আমাকে বলছো এখান থেকে পালিয়ে যেতে? ঐ শয়তান রাজা আমাদের কিচ্ছু করতে পারবে না। আমাদের ভালোবাসার কাছে ওর অশুভ শক্তি পরাজিত হবে। আমি তোমার সাথে এই বিশাল রাজ্যে সারাজীবন কাটিয়ে দিতে চাই প্রিয় সোলেমান।"],
    ["কথক", "প্রেমিকার অভিনয় দেখে আমার বুঝতে আর বাকি রইলো না, পৃথিবী উল্টে গেলেও মাইরের আজ মিস নাই। এর মধ্যে দেখি মেয়েটার বাবা প্রায় কাছে চলে এসেছে। প্রেমিকাকে বললাম, 'তুমি আমার সাথে যাবে কিনা?'"],
    ["প্রেমিকা", "এ জীবন যদি চলে যায়, যাক। তবুও আমি এই রাজ্য ছেড়ে কোথাও যাবো না প্রিয়।"],
    ["কথক", "আমি বললাম, 'থাকো তুমি তোমার রাজ্য নিয়ে, আমি পালালাম। নিজে বাঁচলে বাপের নাম।' যেই দৌড় দিতে যাবো, ঠিক তখনি প্রেমিকা আমার শার্ট টেনে ধরে বলল…"],
    ["প্রেমিকা", "যেতে চাইলে যেতে দিবো না, না না না যেতে দিবো না। তোমায় হৃদ মাঝারে রাখিব, ছেড়ে দিবো না।"],
    ["কথক", "প্রেমিকাকে বললাম, 'আল্লাহর দোহাই লাগে, আমাকে ছেড়ে দেও।' প্রেমিকা আরো শক্ত করে ধরে বলল…"],
    ["প্রেমিকা", "না, তোমাকে এই সুন্দর রাজপ্রাসাদ ছেড়ে যেতে দিবো না।"],
    ["কথক", "এর মধ্যে পিচ্চি মেয়েটার বাবা এসে আমাকে ধরে ফেললো। কোনো কথা না বলে নাক বরাবর দিলো এক ঘুষি। চোখের সামনে কয়েকটা জোনাকি পোকা দেখতে দেখতে ফ্লোরে পড়ে গেলাম। না, জ্ঞান হারাইনি তখনো। কিন্তু প্রেমিকা যখন লোকটাকে বলল…"],
    ["প্রেমিকা", "শয়তান, ছেড়ে দে আমার সোলেমানকে! তুই আমার দেহ পাবি কিন্তু মন পাবি না!"],
    ["কথক", "এই কথা শোনার পর জ্ঞান হারালাম।"],
  ]
);

export const HM_STORY_7: AudioStory = {
  id: "story-hm-dustami",
  title: "দুষ্টামি",
  author: 'রিফাত আহমেদ',
  subtitle: 'হাওয়াই মিঠাই · হাস্যরসাত্মক অডিও গল্প',
  category: 'drama',
  description: "বাচ্চা মেয়ের সাথে দুষ্টামি করে চোখ মারার শাস্তি, ঢিলে প্যান্ট হাতে দৌড় আর অভিনয় কোচিং করা নাটুকে প্রেমিকার তাণ্ডব!",
  defaultVoice: 'Puck',
  characterDirections: HM_STORY_7_DIRECTIONS,
  isBuiltIn: true,
  createdAt: "2026-01-13T00:00:00.000Z",
  tracks: [
    {
      id: "story-hm-dustami-ep-01",
      number: 1,
      title: "দুষ্টামি",
      subtitle: "মার্কেট",
      ambience: "classroom",
      estimatedSeconds: estimateSeconds(HM_STORY_7_CUES),
      cues: HM_STORY_7_CUES,
    },
  ],
};

const HM_STORY_8_DIRECTIONS: ScriptCharacterDirection[] = [
  {
    "speaker": "বর্ণনা",
    "gender": "male",
    "prebuiltVoice": "Puck",
    "direction": "Lively, playful Bangladeshi male narrator voice with crisp comedic pacing"
  },
  {
    "speaker": "নাবিলা",
    "gender": "female",
    "prebuiltVoice": "Kore",
    "direction": "Sharp, witty, fiery young Bangladeshi woman voice shifting from panicked excuse to furious sarcasm and smug revenge"
  },
  {
    "speaker": "নাবিলার মা",
    "gender": "female",
    "prebuiltVoice": "Kore",
    "direction": "Shocked, suspicious, loud Bangladeshi mother voice demanding immediate answers"
  },
  {
    "speaker": "নাসির",
    "gender": "male",
    "prebuiltVoice": "Fenrir",
    "direction": "Cheeky, shameless, overly sweet-talking young Bangladeshi boyfriend turning hilariously shocked at the end"
  },
  {
    "speaker": "বুয়া",
    "gender": "female",
    "prebuiltVoice": "Zephyr",
    "direction": "Simple, polite, helpful Bangladeshi housemaid voice"
  },
  {
    "speaker": "কুলসুম",
    "gender": "female",
    "prebuiltVoice": "Zephyr",
    "direction": "Soft, comically earnest and dramatic young Bangladeshi woman reading a love letter"
  }
];

const HM_STORY_8_CUES: ScriptCue[] = buildCues(
  "story-hm-surprise-again",
  "বর্ণনা",
  [
    ["বর্ণনা", "কুরিয়ারে আসা ব্যাগটা খোলার সাথে সাথে নাবিলা বমি করে দিলো। পাশের ঘর থেকে নাবিলার মা দৌড়ে এসে দরজায় ধাক্কা দিতে দিতে বলল…"],
    ["নাবিলার মা", "তুই বমি করছিস কেন? তোর এ সর্বনাশ কে করল? এক্ষুণি বল!"],
    ["বর্ণনা", "নাবিলা তাড়াহুড়ো করে ব্যাগটা বন্ধ করে খাটের নিচে লুকিয়ে রেখে রুমে পারফিউম ছড়িয়ে দিতে দিতে মাকে বলল…"],
    ["নাবিলা", "শুটকি খাইছি, হজম হয়নি, তাই বমি বমি লাগতেছে।"],
    ["বর্ণনা", "নাবিলার মা এই কথা শুনে দরজার সামনে থেকে চলে গেলো। কুরিয়ার থেকে বিশাল সাইজের ব্যাগ নিয়ে আসার পর নাবিলা খুশিতে নাচানাচি করছিল। ওর বয়ফ্রেন্ড মাঝে মাঝে ওকে না বলে কুরিয়ারে বড় বড় গিফট পাঠায়। আজকেও নাবিলা বড় গিফটের আশায় ব্যাগটা খুলেছিল। কিন্তু ব্যাগ খুলে দেখল, সেখানে গিফটের বদলে রয়েছে একগাদা ময়লা কাপড়। সেই কাপড়ের গন্ধেই নাবিলা বমি করে দিয়েছিল। নাবিলা ব্যাগের মধ্যে পাওয়া চিঠিটা বের করে পড়া শুরু করলো।"],
    ["নাসির", "কলিজার বোঁটা, আজ আমি তোমার জন্য আমার প্রিয় সব কাপড় পাঠিয়ে দিয়েছি। আশা করি তুমি সব কাপড় নিজের ঐ কোমল হাত দিয়ে ডলে ডলে পরিষ্কার করবে। তোমার ঐ কোমল হাতের ছোঁয়ায় আমার ময়লা কাপড় হবে নতুনের মতো উজ্জ্বল ও ঝকঝকে। ইতি, তোমার খরগোশ।"],
    ["বর্ণনা", "চিঠি পড়ে নাবিলা ওর বয়ফ্রেন্ড নাসিরকে ফোন দিয়ে বলল…"],
    ["নাবিলা", "ওই রামছাগল কুনহানকার, কুরিয়ারে এইসব কি পাঠাইছিস?"],
    ["নাসির", "সারপ্রাইজ!"],
    ["নাবিলা", "আরে রাখ তোর সারপ্রাইজ। কয় মাস কাপড়চোপড় ধুতে দিস না, এইডা আগে বল?"],
    ["নাসির", "মাত্র তিন মাস।"],
    ["নাবিলা", "তুই জানিস? তোর কাপড়ের গন্ধে পাশের বাসা থেকে মানুষ এসে বিচার দিয়ে গেছে। আমাদের বাসা থেকে নাকি দুর্গন্ধ ছড়াচ্ছে। ওরা নাকি সিটি কর্পোরেশনে আমাদের নামে বিচার দিবে। তারপর ভয়ে আব্বা, আম্মা, আর আমার পারফিউম তোর ময়লা কাপড়ে মেরে কোনরকমে বাসায় টিকে আছি। আর তুই ছোট ঐডা কি পাঠাইছিস! ঐডাও কেউ অন্য মানুষ দিয়ে ধুয়ে নেয়?"],
    ["নাসির", "আসলে কাপড়গুলার সাথে ওটাও হয়তো ভুলে চলে গেছে। পরে মনে হয়েছে, ভুলে ওটা দিয়ে ফেলেছি।"],
    ["নাবিলা", "ঐ, তুই ফোন রাখ!"],
    ["বর্ণনা", "নাবিলাও কম চালাক না। বাসার বুয়াকে ডেকে বলল…"],
    ["নাবিলা", "খালা, এই কাপড়গুলো ধুয়ে দাও। কেউ কিছু কইলে বলবা তোমার ছেলের কাপড়। আর এই নেও পঞ্চাশ টাকা তোমার বকশিশ।"],
    ["বর্ণনা", "বুয়া খুশি মনে নাবিলার বয়ফ্রেন্ডের কাপড়গুলা নিয়ে ধুতে গেলো। কিন্তু একটু পরেই ফিরে এসে বলল…"],
    ["বুয়া", "আপা, কাপড়ের মধ্যে একটা কাগজ পাইলাম। আপনি তো কইছিলেন কোনো কাগজ পাইলে আপনাকে দেখিয়ে ফেলে দিতে। এই লন কাগজটা।"],
    ["বর্ণনা", "নাবিলার হাতে কাগজ দিয়েই বুয়া আবার রুম থেকে বের হয়ে গেলো। নাবিলা কাগজটা হাতে নিয়েই দেখল, সেটা একটা চিঠি। অন্য কোনো মেয়ে ওর বয়ফ্রেন্ডকে দিয়েছে। চিঠিতে লেখা…"],
    ["কুলসুম", "প্রিয় নাসির, তোমার দেওয়া ময়লা কাপড় আমি নিজ হাত দিয়ে ধুয়ে ধুয়ে পরিষ্কার করেছি। তোমার কাপড় ধুতে ধুতে আমার হাত ছিলে গেছে। দুপুরবেলা যখন সেই হাত দিয়ে খেতে বসেছি, এমন মরিচ হাতে ধরেছিল যে নাক ও চোখের পানি একসাথে আমার কোমল গাল বেয়ে পড়েছে। পরে অবশ্য চামচ দিয়ে খেয়েছি। আসলে খিদা লেগেছিল তো। আশা করি তুমি আমার কাপড় ধোয়া পছন্দ করবে। আর হ্যাঁ, তোমার ঐ ছোট কাপড়টাও আমি যত্ন করে ধুয়েছি। তুমি দেখলেই বুঝবে। ইতি, তোমার কুলসুম।"],
    ["বর্ণনা", "চিঠি পড়ে নাবিলার রাগ ১২০ ডিগ্রিতে উঠে গেল।"],
    ["নাবিলা", "শালার বয়ফ্রেন্ড প্রত্যেক মাসে ওর ময়লা কাপড়চোপড় অন্য মেয়েদের থেকে ধুয়ে নেয়! দাঁড়া, দেখাচ্ছি মজা। ঐ খালা, কাপড়গুলা নিয়ে এদিকে আসো তো।"],
    ["বর্ণনা", "কয়েকদিন পরের ঘটনা। নাবিলা বসে আছে, এমন সময় ওর বয়ফ্রেন্ড ফোন দিয়ে বলল…"],
    ["নাসির", "হ্যালো! তুমি আমার কাপড়চোপড় আলকাতরা দিয়ে ধুয়েছো কেন?"],
    ["নাবিলা", "সারপ্রাইজ।"],
    ["নাসির", "সারপ্রাইজ মানে?"],
    ["নাবিলা", "তুই প্রত্যেক মাসে মাসে তোর অন্য গার্লফ্রেন্ডদের থেকে কাপড় ধুয়ে নেস না?"],
    ["নাসির", "এটা তুমি কিভাবে জানলে?"],
    ["নাবিলা", "সারপ্রাইজ!"],
  ]
);

export const HM_STORY_8: AudioStory = {
  id: "story-hm-surprise-again",
  title: "সারপ্রাইজ এগেইন",
  author: 'রিফাত আহমেদ',
  subtitle: 'হাওয়াই মিঠাই · হাস্যরসাত্মক অডিও গল্প',
  category: 'drama',
  description: "কুরিয়ারে প্রেমিকের পাঠানো সারপ্রাইজ ব্যাগ খুলতেই গন্ধে বমি—তারপর লুকানো চিঠি আর নাবিলার আলকাতরা-প্রতিশোধ!",
  defaultVoice: 'Puck',
  characterDirections: HM_STORY_8_DIRECTIONS,
  isBuiltIn: true,
  createdAt: "2026-01-14T00:00:00.000Z",
  tracks: [
    {
      id: "story-hm-surprise-again-ep-01",
      number: 1,
      title: "সারপ্রাইজ এগেইন",
      subtitle: "বাসা ও ফোনকল",
      ambience: "classroom",
      estimatedSeconds: estimateSeconds(HM_STORY_8_CUES),
      cues: HM_STORY_8_CUES,
    },
  ],
};

const HM_STORY_9_DIRECTIONS: ScriptCharacterDirection[] = [
  {
    "speaker": "কথক",
    "gender": "male",
    "prebuiltVoice": "Puck",
    "direction": "Daydreaming, comically gallant yet terrified young Bangladeshi male narrator ending in crushed disbelief"
  },
  {
    "speaker": "মেয়ে",
    "gender": "female",
    "prebuiltVoice": "Zephyr",
    "direction": "Young Bangladeshi woman shifting brilliantly from sweet, breathless damsel-in-distress flattery to brazen, mocking pickpocket sarcasm"
  }
];

const HM_STORY_9_CUES: ScriptCue[] = buildCues(
  "story-hm-beer-bolod",
  "কথক",
  [
    ["কথক", "রাস্তা দিয়ে হাঁটছিলাম, এমন সময় কে যেন পিছন থেকে জড়িয়ে ধরে বলল…"],
    ["মেয়ে", "ভাইয়া, আমাকে বাঁচান ভাইয়া!"],
    ["কথক", "মেয়েলী কণ্ঠস্বর শুনেই আমার মনের মধ্যে বলে উঠলো, 'ওরে আল্লাহ, মাইয়া!' কোনো পুরুষ এইভাবে পিছন থেকে জড়িয়ে ধরলে নির্ঘাত বলতাম, 'ঐ ছাড় বলতেছি, শালা গায়ে কিছু মাখিস না? ঘামের গন্ধে মরে গেলাম।' কিন্তু যেখানে মেয়ে ধরেছে, সেখানে ঘামের গন্ধ হচ্ছে গিয়ে ছোটখাটো ব্যাপার। আমিও টাইটানিক সিনেমার নায়কের মতো ওভাবেই কিছুক্ষণ চুপচাপ থেকে বললাম, 'এবার ছাড়ুন আপু, আমার হার্টের সমস্যা আছে।' মেয়েটা ছেড়ে দিলে পিছনে তাকিয়ে দেখি, বলিউড নায়িকা বিদ্যা বালানের মতন একটা সুন্দরী মেয়ে আমার সামনে দাঁড়িয়ে। বিদ্যা বালানকে দেখলে আমার মনের মধ্যে যে গানটা বেজে উঠে, এই মেয়েকে দেখেও সেই গানটা বেজে উঠলো, 'উলালা উলালা'। নিজের আবেগকে কন্ট্রোল করে বললাম, 'ব্যাপার কি আপু? কিছু হয়েছে?'"],
    ["মেয়ে", "আর কইয়েন না ভাই, রাস্তা দিয়ে হাঁটছিলাম, এমন সময় একটা পাগলা কুকুর ধাওয়া করেছে। তাই ভয়ে দৌড়ে এসে আপনাকে জড়িয়ে ধরেছি।"],
    ["কথক", "ছোটবেলা থেকে আমিও কুত্তাকে প্রচণ্ড রকম ভয় পাই। পাগলা কুত্তার কথা শুনে উসেইন বোল্টের থেকে জোরে দৌড়ে মেয়েটাকে রেখে পালাতে ইচ্ছে করছিল। কিন্তু একটা মেয়েকে এভাবে পাগলা কুকুরের সামনে রেখে দৌড় দিলে পুরুষ জাতির সম্মান থাকবে না। এসব যখন ভাবছি, ঠিক তখনি মনের মধ্যে বিদ্রোহী কবি বলে উঠলো, 'যায় যাবে এ প্রাণ, তবুও বাঁচাবো এই নারীর সামনে পুরুষ জাতির সম্মান।' সাহস করে সামনে এগিয়ে গিয়ে দেখি, একটা বাচ্চা কুকুর ঘেউ ঘেউ করছে। মনে মনে আল্লাহকে ডেকে যেই না কুকুরটাকে একটা ধমক দিলাম, তখনি কুকুরটা লেজ গুটিয়ে পালালো। আমিও বেশ গর্ব করে মেয়েটাকে বললাম, 'দেখলেন, আমার ভয়ে কুকুরটা কিভাবে দৌড় দিলো।'"],
    ["মেয়ে", "আপনার মতো সাহসী ছেলে আমি খুব কম দেখেছি। আপনার মতো সাহসী আর কিছু ছেলে থাকলে আমেরিকাও আমাদের সাথে যুদ্ধে হেরে যেতো। আপনি বীরদের বীর, দেশ ও জাতির গর্ব। আপনার ফোন নাম্বারটা দিবেন, যদি কোনো সমস্যা না হয়?"],
    ["কথক", "আমি সাথে সাথে মেয়েটাকে আমার নাম্বার দিয়ে দিলাম। সুন্দরী মেয়ে বলে কথা। একটু পর মেয়েটাকে একটা রিকশায় তুলে দিয়ে যখন বাসার দিকে যাচ্ছি, তখন কেন যেন পিছনের পকেটটা খুব হালকা হালকা লাগছিল। হাত দিয়ে দেখি সেখানে আমার মানিব্যাগ নেই। একটু আগেই টিউশনির বেতন পাওয়া তিনটে ১ হাজার টাকার কড়কড়ে নোট! আহা, আমার টাকা! তখনি ফোনে একটা অচেনা নাম্বার থেকে মেসেজ এলো।"],
    ["মেয়ে", "ওরে বলদ রে! তোর মতো বলদ এই শহরে চলে কিভাবে? আর গায়ে কিছু মাখিস না? তোকে জড়িয়ে ধরার সময় তোর গায়ের গন্ধে আমার বমি আসছিল। অনেক কষ্টে আটকে রাখছি। এরপর থেকে ভালো একটা পারফিউম মাখবি। এই শুন, \"ফগ\" খুব ভালো। আর শুন, মাইয়া মানুষ দেখলে কি মাথা ঠিক থাকে না? কতক্ষণ জড়িয়ে ধরে ছিলাম শালা তোরে? সিনেমার নায়কদের মতো চুপচাপ থাকলি কেন? পকেটেও তো বেশি মাল রাখো না। এর পর থেকে বেশি করে রাখবা। বুঝছ সোনা?"],
    ["কথক", "মেয়ের মেসেজ পড়ে কলিজা পুড়ে গেলো। কোথায় বীর আর কোথায় বলদ! মেয়েটা এইভাবে বীর থেকে বলদ বানিয়ে দিলো!"],
  ]
);

export const HM_STORY_9: AudioStory = {
  id: "story-hm-beer-bolod",
  title: "বীর বলদ",
  author: 'রিফাত আহমেদ',
  subtitle: 'হাওয়াই মিঠাই · হাস্যরসাত্মক অডিও গল্প',
  category: 'drama',
  description: "বাচ্চা কুকুর তাড়িয়ে সুন্দরী মেয়ের চোখে বীর সেজে দাঁড়ানো—কিন্তু রিকশায় তুলে দেওয়ার পরই এল অদ্ভুত এক মেসেজ!",
  defaultVoice: 'Puck',
  characterDirections: HM_STORY_9_DIRECTIONS,
  isBuiltIn: true,
  createdAt: "2026-01-15T00:00:00.000Z",
  tracks: [
    {
      id: "story-hm-beer-bolod-ep-01",
      number: 1,
      title: "বীর বলদ",
      subtitle: "রাস্তা",
      ambience: "classroom",
      estimatedSeconds: estimateSeconds(HM_STORY_9_CUES),
      cues: HM_STORY_9_CUES,
    },
  ],
};

const HM_STORY_10_DIRECTIONS: ScriptCharacterDirection[] = [
  {
    "speaker": "কথক",
    "gender": "male",
    "prebuiltVoice": "Puck",
    "direction": "Young Bangladeshi son-in-law narrator voice filled with sheepish panic, childish fear of ghosts, and comic misery"
  },
  {
    "speaker": "শ্বশুর",
    "gender": "male",
    "prebuiltVoice": "Charon",
    "direction": "Older rural Bangladeshi math-teacher father-in-law with authentic village accent, blunt scolding, and exasperated humor"
  }
];

const HM_STORY_10_CUES: ScriptCue[] = buildCues(
  "story-hm-shoshurer-onko",
  "কথক",
  [
    ["কথক", "ঠাস! কে যেন চড় মারল। আমার বুঝতে আর বাকি রইলো না, ঘুমের ঘোরে শ্বশুরের গায়ের উপর পা তুলে দিয়েছি। শ্বশুর বলে উঠলো…"],
    ["শ্বশুর", "ঐ হারামজাদা, গায়ের উপর থেকে পা নামা কইতাছি। তোর মতো বেআক্কেল জামাই আমি জীবনে দেখিনি।"],
    ["কথক", "চোরের মতো আস্তে আস্তে শ্বশুরের শরীরের উপর থেকে পা নামিয়ে নিলাম। গ্রামে শ্বশুর বাড়ি এসেছি শালার বিয়ে খেতে। ঘর ভর্তি মানুষজন। গভীর রাতে যখন প্রচণ্ড ঘুম পেলো, তখন বউ বলল শ্বশুরের কাছে ঘুমাতে। মানুষজন বেশি, ঘুমানোর জায়গা নেই। ওকে এতো করে মানুষের সামনে ইশারায় বুঝালাম, ঘুমের সময় আমার হাত-পায়ের হিসাব থাকে না। কিন্তু না, বউ বুঝল না। কয়েকবার মানুষের আড়ালে পায়েও চিমটি দিয়েছি। তাও বুঝল না। উপায় না দেখে শ্বশুরের পাশে এসে শুয়ে গেলাম। কিন্তু কখন যে ঘুমের ঘোরে পা চলে গেছে! বিছানায় উঠে বসে চোখ ডলতেছি। মনে মনে বউয়ের উপর রেগে গেলাম। কেন যে মেয়েটা এইভাবে রেখে গেলো! এমন সময় পেটের মধ্যে মোচড় দিয়ে উঠলো। বাইরে গিয়ে দেখি আশেপাশে মানুষজন কেউ নেই। অন্ধকার রাত। একা একা কিভাবে বাথরুমে যাই! এদিকে ছোটবেলা থেকেই আমি ভূতের ভয় পাই। ছোটবেলায় মা ছাড়া কখনো রাতে বাথরুমে যাইনি। এখনো বাড়ি এলে মা-কে ডেকে বাথরুমে যাই। কিন্তু এখানে মা, বউ কেউ নেই। উপায় না পেয়ে শ্বশুরের কাছে ফিরে গেলাম। 'শ্বশুর আব্বা? একটা কথা বলি?'"],
    ["শ্বশুর", "কইয়া ফেলা।"],
    ["কথক", "আমি বললাম, 'আব্বা, ছোটবেলা থেকে আমার অনেক ভূতে ভয় হয়। যদি কিছু মনে না করতেন, তাহলে আমার সাথে একটু বাথরুমে যাবেন? পাশে দাঁড়িয়ে থাকলেই হবে।' শ্বশুর আব্বা আমার কথা শুনে হাঁ করে তাকিয়ে রইলো। আমি বললাম, 'আব্বা, একটু তাড়াতাড়ি করেন। নাহলে কিন্তু অঘটন ঘটে যাবে এইখানেই।'"],
    ["শ্বশুর", "চল! চল! চল! তাড়াতাড়ি দৌড় দে।"],
    ["কথক", "আমি কাজ সারছি, আর শ্বশুর আব্বা বাইরে দাঁড়িয়ে আছে। আহা! কি চমৎকার জীবন। এমন শ্বশুর কয়জনার কপালে জুটে! মনে মনে নিজেকে খুব সুখী মনে হলো। এমন সময় পাশে কি যেন নড়াচড়া করতে লাগলো। ভয়ে এক দৌড়ে আমি শ্বশুরের কোলে গিয়ে উঠে উনাকে জড়িয়ে ধরে বললাম, 'শ্বশুর আব্বাগো, ভূত! ভূত!'"],
    ["শ্বশুর", "ওরে বাবা রে! নিচে নাম, মরে গেলাম, মরে গেলাম!"],
    ["কথক", "আমি ভয়ে আরো শক্ত করে শ্বশুর আব্বাকে জড়িয়ে ধরলাম। পরে উনি যখন ধমক দিয়ে উঠলেন, তখন নিচে নেমে এলাম।"],
    ["শ্বশুর", "তুই ছোটো থেকে ভাদাইম্মা ছিলি, সারাজীবন সেই ভাদাইম্মাই থাকবি। আমার মেয়ে কোন চোখ দিয়ে তোরে পছন্দ করছিল আল্লাহ জানে।"],
    ["কথক", "আমার শ্বশুর আমাকে দুই চোখে দেখতে পারে না। আমার দোষ একটাই, আমি তার একমাত্র মেয়েকে নিয়ে পালিয়ে বিয়ে করেছিলাম। মাধ্যমিকে থাকতে আমার শ্বশুর আমার উপর যে নির্যাতন করেছে! সেসব দিনের কথা স্বপ্নে দেখে এখনো ঘুমের মধ্যে আমি চিৎকার করে উঠি। উনি ছিল আমাদের অংকের মাস্টার। কিসব আজগুবি অংক ছিল মাধ্যমিক বইয়ে। যে আমি ব্ল্যাকবোর্ডে দেখে দেখে অংক তুলতে ভুল করতাম, সেই আমি পরীক্ষায় অংকে পাশ করি কিভাবে! স্কুলে যেসব পরীক্ষায় পাশ করেছিলাম, সেসব ছিল আমার পাশে বসা ছাত্রছাত্রীদের কৃতিত্ব। ওদের দেখেই তো পাশ করেছি। আমার শ্বশুরের ক্লাসে সবথেকে কাঁচা ছাত্র ছিলাম আমি। উনি আমাকে উঠতেও পেটাতেন, বসতেও পেটাতেন। আমাকে পেটানো যেন তার রীতিমত ব্যায়াম হয়ে গিয়েছিল। একে তো অংক পারিনি, তার উপর উনার অপমানজনক কথা শুনে প্রতিশোধ নিবো বলেই উনার মেয়ের সাথে প্রেম করি। তারপর পালিয়ে বিয়ে। কিন্তু মানুষ মরলেও নাকি অভ্যাস বদলায় না। ঠিক তেমনি আমার শ্বশুরের অভ্যাস যায়নি। প্রথম যেদিন আমরা স্বামী-স্ত্রী উনার সামনে হাজির হয়ে মাফ চাইলাম, উনি হঠাৎ করে ক্লাস সেভেনের একটা পাটিগণিত দিয়ে বললেন…"],
    ["শ্বশুর", "এটা করে দেখা, তাহলে মাফ করে দিবো।"],
    ["কথক", "পাশের বাড়ির ছোট ছেলেটা সেদিন সাহায্য করেছিল বলে অংকটা পেরেছিলাম। তারপর থেকে শ্বশুর আব্বা আমার কোনো দোষ পেলেই একটা না একটা অংক নিয়ে আমার সামনে এসে হাজির হয়। আমিও কম যাই না। সব ক্লাসের অংকের গাইড কিনে রেখেছি। শ্বশুর বাড়ি এলেই সাথে করে সেসব নিয়ে আসি। কালকে রাতের ভুলের জন্য আজকেও অংক করতে দিয়েছে। কিন্তু দুঃখের কথা, শালার বিয়ের নানান রকম খাবারের কথা মনে করে অংকের গাইড আনতে ভুলে গেছি। কিভাবে যে করি অংকটা! কেউ কি সাহায্য করবেন?"],
  ]
);

export const HM_STORY_10: AudioStory = {
  id: "story-hm-shoshurer-onko",
  title: "শ্বশুরের অংক",
  author: 'রিফাত আহমেদ',
  subtitle: 'হাওয়াই মিঠাই · হাস্যরসাত্মক অডিও গল্প',
  category: 'drama',
  description: "অংকের মাস্টার শ্বশুরের পাশে ঘুম, গভীর রাতে ভূতের ভয় আর প্রতিটি ভুলের শাস্তি হিসেবে ক্লাস সেভেনের পাটিগণিত!",
  defaultVoice: 'Puck',
  characterDirections: HM_STORY_10_DIRECTIONS,
  isBuiltIn: true,
  createdAt: "2026-01-16T00:00:00.000Z",
  tracks: [
    {
      id: "story-hm-shoshurer-onko-ep-01",
      number: 1,
      title: "শ্বশুরের অংক",
      subtitle: "গ্রামের শ্বশুরবাড়ি, গভীর রাত",
      ambience: "hotel_night",
      estimatedSeconds: estimateSeconds(HM_STORY_10_CUES),
      cues: HM_STORY_10_CUES,
    },
  ],
};

export const HAWAI_MITHAI_STORIES: AudioStory[] = [HM_STORY_1, HM_STORY_2, HM_STORY_3, HM_STORY_4, HM_STORY_5, HM_STORY_6, HM_STORY_7, HM_STORY_8, HM_STORY_9, HM_STORY_10];
