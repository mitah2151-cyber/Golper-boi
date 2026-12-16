import { EPISODE_1_TO_5_CUES } from './madamScriptPart1';
import { EPISODE_6_TO_11_CUES } from './madamScriptPart2';
import type {
  EpisodeMeta,
  ReconciliationItem,
  ScriptCue,
  SpeakerId,
  VoiceCastProfile,
} from './madamTypes';

export * from './madamTypes';

export const ALL_SCRIPT_CUES: ScriptCue[] = [
  ...EPISODE_1_TO_5_CUES,
  ...EPISODE_6_TO_11_CUES,
];

export const EPISODES_META: EpisodeMeta[] = [
  {
    number: 1,
    titleBn: 'পর্ব ০১ — লাস্ট বেঞ্চের চ্যালেঞ্জ',
    subtitleBn: 'ঢাকা বিশ্ববিদ্যালয় ক্লাসরুম ও বাসমতী চালের কৌতুক',
    pdfPages: 'পৃষ্ঠা ১–২',
    setting: 'ঢাকা বিশ্ববিদ্যালয় লেকচার হল',
    ambience: 'classroom',
    summary:
      'লাস্ট বেঞ্চে গল্প করার অপরাধে ২৯ বছর বয়সী ম্যাডামের সামনে দাঁড়ায় ইমু ও তপু। তর্কের এক পর্যায়ে ম্যাডাম ১০টি প্রশ্নের চ্যালেঞ্জ ছুড়ে দেন, আর জবাবে ইমু চায় কক্সবাজারে তিন দিনের ডেটিং ও একটি চুমু।',
  },
  {
    number: 2,
    titleBn: 'পর্ব ০২ — দশ প্রশ্নের পরীক্ষা',
    subtitleBn: 'সোশ্যাল ফোবিয়া, পাওলো কোয়েলহো ও শেষ প্রশ্ন',
    pdfPages: 'পৃষ্ঠা ২–৩',
    setting: 'ঢাকা বিশ্ববিদ্যালয় লেকচার হল',
    ambience: 'classroom',
    summary:
      'নয়টি প্রশ্নেরই অপ্রত্যাশিত ও যুক্তিপূর্ণ উত্তর দিয়ে পুরো ক্লাসকে চমকে দেয় ইমু। চোখে জল নিয়ে ম্যাডাম ছুড়ে দেন দশম ও শেষ প্রশ্ন—একটি কুকুর একটি জঙ্গলের কতদূর পর্যন্ত দৌঁড়াতে পারবে?',
  },
  {
    number: 3,
    episodeTitle: 'পর্ব ০৩',
    titleBn: 'পর্ব ০৩ — কক্সবাজারের প্রথম সন্ধ্যা',
    subtitleBn: 'চ্যালেঞ্জ জয়, সাগরতীরের হাঁটা ও পাশের রুমের রহস্য',
    pdfPages: 'পৃষ্ঠা ৪–৫',
    setting: 'বাসযাত্রা ও কক্সবাজার সৈকত',
    ambience: 'shore_dusk',
    summary:
      'দশম প্রশ্নের সঠিক উত্তর দিয়ে কক্সবাজারের উদ্দেশ্যে রওনা হয় ইমু ও ম্যাডাম। সৈকতে হাঁটতে হাঁটতে উঠে আসে ম্যাডামের বাবা-মায়ের ডিভোর্স এবং ইমুর ব্যাগের পুরোনো কবিতার কাগজ।',
  } as EpisodeMeta,
  {
    number: 4,
    titleBn: 'পর্ব ০৪ — ভয়ের আড়াল ও ছোটবোন তুলি',
    subtitleBn: 'তাওসীর স্মৃতি, ছোটবোনের মৃত্যুসংবাদ ও বরগুনার আবীর',
    pdfPages: 'পৃষ্ঠা ৬–৭',
    setting: 'কক্সবাজার হোটেল কক্ষ ও বারান্দা',
    ambience: 'hotel_night',
    summary:
      'রাতের হোটেল রুমে ইমু হঠাৎ বলে বসে ম্যাডামের মৃত ছোটবোনের কথা। স্তব্ধ হয়ে যান ম্যাডাম। পরদিন সকালে পাশের রুমের আবীরের সাথে কথা বলে ম্যাডাম জানতে পারেন ইমু আবারও মিথ্যে বলেছে।',
  },
  {
    number: 5,
    titleBn: 'পর্ব ০৫ — ভুতুড়ে বক্স ও আইনা',
    subtitleBn: 'পানাম সিটির ১৮ নং ভবন, সাক্ষাৎকার ও বড় হতে থাকা বক্স',
    pdfPages: 'পৃষ্ঠা ৮–৯',
    setting: 'কক্সবাজার সৈকত ও রাতের রুম',
    ambience: 'shore_dusk',
    summary:
      'সকালের চড়ের পর ইমু ম্যাডামকে শোনায় পানাম সিটির ভুতুড়ে বক্সের গল্প—যেটি প্রথম দেখলে পরের শুক্রবার মধ্যরাতে সাগরপাড়ে মৃত আত্মীয়ের সাথে ১৩ মিনিট ২২ সেকেন্ড কথা বলা যায়।',
  },
  {
    number: 6,
    titleBn: 'পর্ব ০৬ — মায়াময় স্বার্থপরতা',
    subtitleBn: 'গালে চুমু, বরগুনার ছেলেদের গান ও থেকে যাওয়ার সিদ্ধান্ত',
    pdfPages: 'পৃষ্ঠা ১০–১১',
    setting: 'সকালের সমুদ্র ও সন্ধ্যা',
    ambience: 'shore_dusk',
    summary:
      'ভয়ে কাঁপতে থাকা ম্যাডামকে জড়িয়ে ধরে গালে চুমু খায় ইমু। পরদিন হঠাৎই ইমু নির্বিকার হয়ে যায় এবং চলে যাওয়ার প্রস্তুতি নেয়, কিন্তু ম্যাডাম ঠিক করেন আগামী শুক্রবার পর্যন্ত কক্সবাজারেই থাকবেন।',
  },
  {
    number: 7,
    titleBn: 'পর্ব ০৭ — ম্যাডামের পাল্টা চ্যালেঞ্জ',
    subtitleBn: 'দশ প্রশ্নের ভাইভা ও গাঁজাবাবার উপহার দেওয়া কবিতা',
    pdfPages: 'পৃষ্ঠা ১২–১৩',
    setting: 'কক্সবাজার হোটেল কক্ষ',
    ambience: 'hotel_night',
    summary:
      'ইমুকে ধরে রাখতে ম্যাডাম নিজেই পাল্টা দশটি প্রশ্নের চ্যালেঞ্জ দেন। নয়টি প্রশ্নেরই নির্ভুল উত্তর দেন তিনি, কিন্তু দশম প্রশ্নে এসে আটকে যান—তপু ইমুর জন্মদিনে কোন কবিতাটি উপহার দিয়েছিল?',
  },
  {
    number: 8,
    titleBn: 'পর্ব ০৮ — বক্স রেখে বিদায়',
    subtitleBn: '০.২৫ সে.মি. দর্শন, ফোলা চোখ ও একা ফেলে যাওয়া',
    pdfPages: 'পৃষ্ঠা ১৪–১৫',
    setting: 'হোটেল ডাইনিং ও বিদায়বেলা',
    ambience: 'shore_dusk',
    summary:
      'সারারাত কেঁদে সকালে ইমুকে বিদায় জানান ম্যাডাম। ইমু ভুতুড়ে বক্সটি ম্যাডামের কাছেই রেখে ঢাকায় রওনা দেয়, আর পেছন থেকে ভীত-কাতর কণ্ঠে ম্যাডাম তাকে ডাকেন।',
  },
  {
    number: 9,
    titleBn: 'পর্ব ০৯ — হ্যালুসিনেশন ও গান্ধীবাদী তুহিন',
    subtitleBn: 'হোটেলবয়ের কড়া নাড়া, অহিংস তুহিন ও মধ্যরাতের ফোন',
    pdfPages: 'পৃষ্ঠা ১৬–১৭',
    setting: 'কক্সবাজার হোটেল ও ডাইনিং হল',
    ambience: 'hotel_night',
    summary:
      'একা রুমে অদৃশ্য হতে থাকা বক্সের ভয়ে দিন কাটে ম্যাডামের। সকালে পরিচয় হয় অদ্ভুত অহিংস গান্ধীবাদী তুহিনের সাথে। রাতে আবার বক্স বড় হতে দেখে ইমুকে ফোন করলে ইমু দাবি করে—বক্সটি তো তার হাতে, মিরপুরে!',
  },
  {
    number: 10,
    titleBn: 'পর্ব ১০ — বাস্তবতা ও শেষ প্রস্তুতি',
    subtitleBn: 'মস্তিষ্কের খেল, বিড়ি রজনী ও মৃত মায়ের গল্প',
    pdfPages: 'পৃষ্ঠা ১৮–২০',
    setting: 'ফোনালাপ ও শেষ শুক্রবারের কক্সবাজার',
    ambience: 'midnight_sea',
    summary:
      'মিরপুর থেকে ফোনে ইমু বাস্তবতা আর হ্যালুসিনেশনের তত্ত্ব শোনায়। মধ্যরাতে ম্যাডামের কান্নায় আবার কক্সবাজারে ফিরে আসে সে। শেষ বিকেলে ম্যাডাম বক্সটি কোলে নিয়ে অপেক্ষা করেন সেই মধ্যরাতের।',
  },
  {
    number: 11,
    titleBn: 'পর্ব ১১ (শেষপর্ব) — বাবুইপাখি',
    subtitleBn: 'তুলির সাথে কথা, তপুর খসড়া সংলাপ ও আজহার ভাইয়ের আগমন',
    pdfPages: 'পৃষ্ঠা ২১–২৩',
    setting: 'মধ্যরাতের সৈকত ও এক বছর পরের ক্যাফে',
    ambience: 'midnight_sea',
    summary:
      'মধ্যরাতে সাগরপাড়ে ছোটবোন তুলির সাথে কথা বলেন ম্যাডাম। জানা যায় ইমুর লুকানো সত্য ও তপুর জন্য তৈরি রাখা খসড়া সংলাপ। এক বছর পর ইমু ম্যাডামকে মুখোমুখি করে তার কিশোরী প্রেম আজহার ভাইয়ের সামনে।',
  },
];

export const VOICE_CAST: VoiceCastProfile[] = [
  {
    speaker: 'ইমু',
    roleTitle: 'প্রধান ন্যারেটর ও গল্পের কেন্দ্রীয় কণ্ঠ',
    voiceDescription:
      'তরুণ পুরুষ কণ্ঠ; স্বাভাবিক, প্রাণবন্ত, গল্প বলার উপযোগী। সব বর্ণনা ও ইমুর সংলাপ একই কণ্ঠে।',
    prebuiltVoice: 'Puck',
    gender: 'male',
    styleDirective:
      'Natural Bangladeshi Bengali young male storyteller, lively and expressive, intimate radio drama narration',
  },
  {
    speaker: 'ম্যাডাম',
    roleTitle: 'প্রিয়া / প্রফেসর',
    voiceDescription:
      'নারী কণ্ঠ; শুরুতে দৃঢ় ও তীক্ষ্ণ, পরে নরম, আবেগপ্রবণ ও স্মৃতিকাতর।',
    prebuiltVoice: 'Kore',
    gender: 'female',
    styleDirective:
      'Articulate Bangladeshi Bengali woman, age 29, firm academic authority shifting into tender vulnerability',
  },
  {
    speaker: 'তপু',
    roleTitle: 'তানভীর হাসান তপু (গাঁজাবাবা)',
    voiceDescription:
      'তরুণ পুরুষ কণ্ঠ; সহজ-সরল, বন্ধুসুলভ, মাঝে মাঝে আবেগী।',
    prebuiltVoice: 'Fenrir',
    gender: 'male',
    styleDirective:
      'Warm, casual Bangladeshi young male friend, slightly laid-back yet deeply emotional',
  },
  {
    speaker: 'তুহিন',
    roleTitle: 'গান্ধীবাদী অতিথি (বরগুনা)',
    voiceDescription: 'পুরুষ কণ্ঠ; ধীর, নম্র ও অতিরিক্ত বিনয়ী।',
    prebuiltVoice: 'Charon',
    gender: 'male',
    styleDirective:
      'Slow, overly polite, gentle, ultra-humble Bangladeshi Bengali male voice',
  },
  {
    speaker: 'আবীর',
    roleTitle: 'বরগুনার বন্ধু',
    voiceDescription: 'তরুণ পুরুষ কণ্ঠ; স্বাভাবিক, সরাসরি ও সতর্ক।',
    prebuiltVoice: 'Fenrir',
    gender: 'male',
    styleDirective:
      'Clear, straightforward, observant young Bangladeshi male voice',
  },
  {
    speaker: 'আজহার ভাই',
    roleTitle: 'ইমুর বড়ভাই ও তুলির প্রাক্তন শিক্ষক',
    voiceDescription: 'পরিণত পুরুষ কণ্ঠ; শান্ত, গম্ভীর ও স্নেহময়।',
    prebuiltVoice: 'Charon',
    gender: 'male',
    styleDirective:
      'Mature, calm, deep, affectionate Bangladeshi Bengali male voice',
  },
  {
    speaker: 'আইনা',
    roleTitle: 'সৈকতের মাইক হাতে সাক্ষাৎকারগ্রহীতা',
    voiceDescription: 'কোমল ও প্রাণবন্ত নারী পার্শ্বকণ্ঠ।',
    prebuiltVoice: 'Zephyr',
    gender: 'female',
    styleDirective:
      'Bright, curious young Bangladeshi female interviewer voice',
  },
  {
    speaker: 'হোটেলবয়',
    roleTitle: 'হোটেল কর্মী',
    voiceDescription: 'সাধারণ বিনীত পুরুষ পার্শ্বকণ্ঠ।',
    prebuiltVoice: 'Charon',
    gender: 'male',
    styleDirective: 'Polite, respectful young Bangladeshi male hotel staff voice',
  },
  {
    speaker: 'বরগুনার ছেলে',
    roleTitle: 'বরগুনার দলের বক্তা',
    voiceDescription: 'স্বাভাবিক হাসিখুশি পুরুষ পার্শ্বকণ্ঠ।',
    prebuiltVoice: 'Fenrir',
    gender: 'male',
    styleDirective: 'Amused, conversational young Bangladeshi male voice',
  },
];

export const PERFORMANCE_RULES: string[] = [
  'ইমুর প্রতিটি ট্যাগে আলাদা ভয়েস নয়—একই কণ্ঠ, শুধু আবেগ ও বলার ভঙ্গি বদলাবে।',
  'অন্য চরিত্রের সংলাপের আগে-পরে স্বাভাবিক ছোট বিরতি রাখবে, যেন রেডিও নাটকের কথোপকথন মনে হয়।',
  'গল্পের কোনো বাক্য, ঘটনা বা সংলাপ বাদ, সংক্ষেপ বা নতুন করে লেখা যাবে না।',
  'আবহসংগীত ও সাউন্ড এফেক্ট খুব সংযতভাবে: দৃশ্য বদল, রহস্য, আবেগ বা গুরুত্বপূর্ণ বিরতিতে। সংলাপ ঢেকে দেওয়া যাবে না।',
  'সব কণ্ঠে স্বাভাবিক বাংলাদেশি বাংলা উচ্চারণ অগ্রাধিকার পাবে।',
];

export const RECONCILIATION_AUDIT: ReconciliationItem[] = [
  {
    id: 'rec-01',
    episode: 1,
    pdfPage: 1,
    kind: 'restored_line',
    summaryBn: 'বর্ণনাংশ সংযোজন: "ছেলে দুটার মধ্য থেকে আমি বললাম—"',
    detailBn:
      'মূল PDF-এর ১ম পৃষ্ঠায় ইমুর প্রথম সংলাপের আগে "ছেলে দুটার মধ্য থেকে আমি বললাম" অংশটি ছিল, যা স্ক্রিপ্টে সংযুক্ত করা হয়েছে।',
  },
  {
    id: 'rec-02',
    episode: 1,
    pdfPage: 1,
    kind: 'restored_line',
    summaryBn: 'বাদ পড়া বাক্য উদ্ধার: "আমি একথায় সামান্য অপমানবোধ করলাম..."',
    detailBn:
      'বাসমতী চালের সংলাপের পূর্বে "আমি একথায় সামান্য অপমানবোধ করলাম, কিন্তু পরক্ষণেই নিজেকে সামলে নিয়ে বললাম—" বাক্যটি PDF পৃষ্ঠা ১ থেকে পুনরুদ্ধার করা হয়েছে।',
  },
  {
    id: 'rec-03',
    episode: 2,
    pdfPage: 2,
    kind: 'restored_word',
    summaryBn: 'বাদ পড়া শব্দ উদ্ধার: "স্প্রে" ও বর্ণনাংশ',
    detailBn:
      'PDF পৃষ্ঠা ২-এ "এই থুথু স্প্রে এর মতো করে শ্রোতাকে ভিজিয়ে দেয়" লেখা ছিল; স্ক্রিপ্ট থেকে "স্প্রে" শব্দটি এবং "আমি ইডিয়টের মতো হেসে বললাম—" অংশটি বাদ পড়েছিল, যা যোগ করা হয়েছে।',
  },
  {
    id: 'rec-04',
    episode: 5,
    pdfPage: 8,
    kind: 'restored_line',
    summaryBn: 'অবিকল মূল পাঠ ও বাক্য সংযোজন',
    detailBn:
      'PDF পৃষ্ঠা ৮–৯ থেকে "আমি একটু লজ্জিত গলায় বললাম—", "মাঝামাঝি ব্যাপারগুলো সবমসময় সুন্দর হয়" এবং "আমার হাসিরমাত্রা আরও বেড়ে গেল।" অংশগুলো সম্পূর্ণ যুক্ত করা হয়েছে।',
  },
  {
    id: 'rec-05',
    episode: 7,
    pdfPage: 12,
    kind: 'restored_line',
    summaryBn: 'বাদ পড়া বাক্যাংশ উদ্ধার: "সময়ের পুনরাবৃত্তি।"',
    detailBn:
      'চতুর্থ প্রশ্নের শেষে ম্যাডামের হাসির পর PDF পৃষ্ঠা ১২-এর "সময়ের পুনরাবৃত্তি।" লাইনটি স্ক্রিপ্টে বাদ পড়েছিল; সম্পূর্ণ যুক্ত করা হয়েছে।',
  },
  {
    id: 'rec-06',
    episode: 7,
    pdfPage: 13,
    kind: 'restored_word',
    summaryBn: 'বাদ পড়া শব্দ উদ্ধার: "ভ্রু" (মোনালিসার প্রশ্ন)',
    detailBn:
      'PDF পৃষ্ঠা ১৩-এ "কারণ রেঁনেসার যুগে ভ্রু শেভ করে ফেলাটাই ছিল তখনকার ফ্যাশন" লেখা ছিল; স্ক্রিপ্টে "ভ্রু" শব্দটি ও পরের "আমি তার দিকে কিছুক্ষণ তাকিয়ে থেকে বললাম—" বাক্যটি পুনরুদ্ধার করা হয়েছে।',
  },
  {
    id: 'rec-07',
    episode: 8,
    pdfPage: 15,
    kind: 'restored_line',
    summaryBn: 'বাদ পড়া ন্যারেশন উদ্ধার: বিদায়বেলার শেষ মুহূর্ত',
    detailBn:
      'পর্ব ৮-এর শেষে "ইমু... এই..." এবং "তুমি কি সত্যিই চলে যাচ্ছো...?"-এর মধ্যবর্তী "আমি হাসিমুখে পেছনের দিকে তাকালাম। শেষ সময়ে হলেও একটু ভালবাসার খুব দরকার। তিনি বক্সের দিকে তাকিয়ে কাঁপা কাঁপা গলায় বললেন—" অংশটি PDF পৃষ্ঠা ১৫ থেকে পুনরুদ্ধার করা হয়েছে।',
  },
  {
    id: 'rec-08',
    episode: 9,
    pdfPage: 17,
    kind: 'restored_line',
    summaryBn: 'বাদ পড়া সংলাপ ও ন্যারেশন উদ্ধার + বানান সংশোধন',
    detailBn:
      'PDF পৃষ্ঠা ১৭ থেকে ম্যাডামের "প্লিজ হেসো না, বক্সটা সত্যিই আবার বড় হচ্ছে।" সংলাপসহ ইমুর হাসির দুইটি ন্যারেশন লাইন পুনরুদ্ধার এবং "গাঁজাবার" -> "গাঁজাবাবার" সংশোধন করা হয়েছে।',
  },
  {
    id: 'rec-09',
    episode: 10,
    pdfPage: 18,
    kind: 'speaker_fix',
    summaryBn: 'বক্তা ট্যাগ সংশোধন: "আমি যে একটু আগে দ্যাখলাম, তা বড়-ছোট হচ্ছে।"',
    detailBn:
      'পর্ব ১০-এর স্ক্রিপ্টে লাইনটি ভুলবশত ইমুর সংলাপের ভেতর ঢুকে গিয়েছিল; PDF পৃষ্ঠা ১৮ অনুযায়ী এটি ম্যাডামের সংলাপ হিসেবে আলাদা করা হয়েছে এবং পৃষ্ঠা ১৯-এ "তিমি" -> "তিনি" সংশোধন করা হয়েছে।',
  },
  {
    id: 'rec-10',
    episode: 11,
    pdfPage: 22,
    kind: 'restored_line',
    summaryBn: 'বাদ পড়া লাইন ও শেষ দৃশ্যের শব্দ পুনরুদ্ধার',
    detailBn:
      'PDF পৃষ্ঠা ২২-এ "গাঁজাবাবা হো হো করে হেসে উঠবে, যেন এর চে\' আর মজার কথা অই পৃথিবীতে নেই। হাসতে হাসতেই বলবে—" লাইনটি, "আমি ম্যাডামের চোখের দিকে তাকিয়ে বললাম—" এবং পৃষ্ঠা ২৩-এ "নিয়ে চোখমুখ গরম করে" অংশটি সম্পূর্ণ পুনরুদ্ধার করা হয়েছে।',
  },
];

export function getCuesByEpisode(episodeNumber: number): ScriptCue[] {
  return ALL_SCRIPT_CUES.filter((c) => c.episode === episodeNumber);
}

export function getVoiceProfile(speaker: SpeakerId): VoiceCastProfile {
  return (
    VOICE_CAST.find((v) => v.speaker === speaker) ?? VOICE_CAST[0]
  );
}

export function formatEpisodeScriptText(episodeNumber: number): string {
  const meta = EPISODES_META.find((e) => e.number === episodeNumber);
  const cues = getCuesByEpisode(episodeNumber);
  const header = meta
    ? `[${meta.titleBn} | PDF ${meta.pdfPages}]\n\n`
    : `[পর্ব ${episodeNumber}]\n\n`;
  const lines = cues.map((cue) => {
    const tag = cue.isNarration
      ? `[${cue.speaker} - ${cue.delivery}]`
      : `[${cue.speaker} - ${cue.delivery}]`;
    return `${tag}: ${cue.text}`;
  });
  return `${header}${lines.join('\n')}\n`;
}

export function formatMasterScriptText(): string {
  const preamble = `[AUDIO DRAMA / NARRATOR-FIRST COMPLETE RECONCILED SCRIPT — ম্যাডাম]\nমূল রচনা: Imran Hossain Emu | PDF (২৩ পৃষ্ঠা) মিলিয়ে সম্পূর্ণ যাচাইকৃত সংস্করণ\n\n[VOICE CAST — কম কণ্ঠ, স্থির পরিচয়]\n${VOICE_CAST.map(
    (v) => `- ${v.speaker} (${v.roleTitle}): ${v.voiceDescription}`
  ).join('\n')}\n\n[PERFORMANCE RULES]\n${PERFORMANCE_RULES.map(
    (r, idx) => `${idx + 1}. ${r}`
  ).join('\n')}\n\n[SCRIPT START]\n`;

  const body = EPISODES_META.map((ep) => formatEpisodeScriptText(ep.number)).join(
    '\n────────────────────────────────────────\n\n'
  );
  return `${preamble}\n${body}\n[SCRIPT END]\n`;
}
