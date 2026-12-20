import type {
  AudioStory,
  ScriptCharacterDirection,
  ScriptCue,
  VoiceCastProfile,
} from './madamTypes';

export const OSHORIRI_VOICE_CAST: VoiceCastProfile[] = [
  {
    speaker: 'রানা',
    roleTitle: 'প্রধান ন্যারেটর ও চরিত্র',
    voiceDescription: 'তরুণ পুরুষ কণ্ঠ; স্বাভাবিক গল্প বলার ভঙ্গি, ভয়ের মুহূর্তে আতঙ্ক ও উত্তেজনা',
    prebuiltVoice: 'Puck',
    gender: 'male',
    styleDirective:
      'Young Bangladeshi male lead narrator, natural suspenseful storytelling tone, shifting to fear, tension, and breathless panic during horror moments',
  },
  {
    speaker: 'কালু কাকা',
    roleTitle: 'কালু কাকা (কবিরাজ)',
    voiceDescription: 'মধ্যবয়স্ক ভারী, আত্মবিশ্বাসী ও রহস্যময় পুরুষ কণ্ঠ; বিপদে আতঙ্কিত',
    prebuiltVoice: 'Charon',
    gender: 'male',
    styleDirective:
      'Middle-aged Bangladeshi male occultist voice, deep, confident, eerie and mysterious, unsettling laugh when laughing, terrified and urgent during danger',
  },
  {
    speaker: 'গ্রামের মানুষ',
    roleTitle: 'গ্রামের মানুষ',
    voiceDescription: 'সাধারণ পুরুষ কণ্ঠ; চাপা বিস্ময় ও স্বাভাবিক ভঙ্গি',
    prebuiltVoice: 'Fenrir',
    gender: 'male',
    styleDirective:
      'Ordinary Bangladeshi village male voice, subdued shock, hushed serious tone',
  },
];

const OSHORIRI_CHARACTER_DIRECTIONS: ScriptCharacterDirection[] = [
  {
    speaker: 'রানা',
    gender: 'male',
    prebuiltVoice: 'Puck',
    direction:
      'তরুণ পুরুষ কণ্ঠ; স্বাভাবিক গল্প বলার ভঙ্গি, ভয়ংকর ঘটনা বর্ণনার সময় আতঙ্ক ও উত্তেজনা',
  },
  {
    speaker: 'কালু কাকা',
    gender: 'male',
    prebuiltVoice: 'Charon',
    direction:
      'মধ্যবয়স্ক পুরুষ কণ্ঠ; কিছুটা ভারী, আত্মবিশ্বাসী ও রহস্যময়; হাসির সময় অস্বাভাবিক ও অস্বস্তিকর; বিপদের মুহূর্তে আতঙ্ক ও তাড়াহুড়ো',
  },
  {
    speaker: 'গ্রামের মানুষ',
    gender: 'male',
    prebuiltVoice: 'Fenrir',
    direction: 'সাধারণ পুরুষ কণ্ঠ; স্বাভাবিক, চাপা বিস্ময়ের কণ্ঠে',
  },
];

const OSHORIRI_CUES: ScriptCue[] = [
  // INTRO
  {
    id: 'oshoriri-c1',
    episode: 1,
    pdfPage: 1,
    speaker: 'রানা',
    isNarration: true,
    delivery: 'রহস্যময়, ধীর কণ্ঠে',
    text: 'পাশের গ্রামের বজ্রপাতে ছেলেটা মরবার পর থেকেই কালু কাকা লাশ চুরির সুযোগ খুঁজছে। কয়েকদিন রাতে লাশটা চুরি করতে গিয়েও বারবার ঘুরে আসতে হয়েছে। কয়েক রাত কবরস্থানে চুপিচুপি বসে থাকা ছাড়া আর কোনো উপায় ছিল না। একটু পরপর একজন না একজন এসে কবর পাহারা দিয়ে যাচ্ছে। অবস্থা এমন যে সেখানে কবর না, কোনো হিরের খনি পাহারা দেওয়া হচ্ছে!',
  },
  // দৃশ্য ১: কালু কাকার পরিচয়
  {
    id: 'oshoriri-c2',
    episode: 1,
    pdfPage: 1,
    speaker: 'রানা',
    isNarration: true,
    delivery: 'স্বাভাবিক বর্ণনায়',
    text: 'কালু কাকা কবিরাজ। ছোটবেলা থেকে এসব ভূতপ্রেত নিয়ে ঘাঁটাঘাঁটি করার অভ্যাস। খুব অল্পবয়সে বাড়ি থেকে পালিয়ে কোনো এক সন্ন্যাসীর সাথে আট বছর কাটিয়ে তারপর বাড়ি ফিরেছে। বিয়েশাদি করেনি। একবার প্রশ্নও করেছিলাম—',
  },
  {
    id: 'oshoriri-c3',
    episode: 1,
    pdfPage: 1,
    speaker: 'রানা',
    isNarration: false,
    delivery: 'কৌতূহলী ভঙ্গিতে',
    text: 'কাকা, বিয়েশাদি করবে না?',
  },
  {
    id: 'oshoriri-c4',
    episode: 1,
    pdfPage: 1,
    speaker: 'কালু কাকা',
    isNarration: false,
    delivery: 'গম্ভীর, আত্মবিশ্বাসী কণ্ঠে',
    text: 'কবিরাজদের বিয়ে করলে ক্ষমতা নষ্ট হয়ে যায়।',
  },
  {
    id: 'oshoriri-c5',
    episode: 1,
    pdfPage: 1,
    speaker: 'রানা',
    isNarration: true,
    delivery: 'স্বাভাবিক, রহস্যময় বর্ণনায়',
    text: 'ছেলেটার মরার খবর শুনবার পর থেকেই কালু কাকা সব রকম চেষ্টা করছে লাশটা সংগ্রহ করার। এসব লাশ দিয়ে নাকি অসাধ্য সাধন করা যায়। বিশেষত লাশের মুণ্ডু দিয়ে দুনিয়াতে এমন কিছু নাই যেটা করা যায় না। ছেলেটার বয়স, মরবার দিন, সব মিলে লাশটা একদম মন্ত্রসাধনা করার জন্য উপযুক্ত।',
  },
  // দৃশ্য ২: ঝড়ের রাতে যাত্রা
  {
    id: 'oshoriri-c6',
    episode: 1,
    pdfPage: 2,
    speaker: 'রানা',
    isNarration: true,
    delivery: 'রহস্যময় উত্তেজনায়',
    text: 'অবশেষে এলো সেই সুযোগ। আষাঢ় মাস, সন্ধেবেলা থেকেই মুষলধারে বৃষ্টি পড়ছে। সম্পূর্ণ আকাশ কয়লা কালো হয়ে আছে। বিদ্যুৎ চমকানোর আলো ছাড়া অন্ধকারে নিজের হাতকেও দেখা যায় না। এমন সময় আমি আর কালু কাকা পাশের গ্রামের ভিটের কবরস্থানের দিকে রওনা হলাম। গ্রামের রাস্তা, কাদা আর বৃষ্টির পানিতে কাদা মাখামাখি হয়ে আছে। রাস্তা দিয়ে না গিয়ে গ্রামের মাঠ দিয়ে পাশের গ্রামের দিকে এগিয়ে যাচ্ছিলাম। আমার হাতে একটা বাঁশের লাঠি আর কালু কাকার হাতে রয়েছে বিশাল এক রামদা। মনে মনে খুব ভয় পাচ্ছিলাম। যদি উল্টাপাল্টা কিছু হয়ে যায়! এক হাঁটু পানির মধ্যে দিয়ে দুজন এগিয়ে যাচ্ছি। চারপাশে পানির উপর বৃষ্টির শব্দের থেকে আমাদের পানি ভেঙে এগিয়ে যাওয়ার শব্দ বেশি করে কানে ভেসে আসছিল। মাঝেমাঝে মনে হচ্ছিল আমাদের পিছনেও কে যেন পানির মধ্যে দিয়ে আমাদের অনুসরণ করছে। বারকয়েক পিছু ফিরে তাকিয়েও তার অস্তিত্ব খুঁজে পেলাম না।',
  },
  // দৃশ্য ৩: কবরস্থানে পৌঁছানো
  {
    id: 'oshoriri-c7',
    episode: 1,
    pdfPage: 2,
    speaker: 'রানা',
    isNarration: true,
    delivery: 'ধীর, চাপা উত্তেজনায়',
    text: 'যখন কবরস্থানে পৌঁছালাম তখন প্রায় গভীর রাত। কালু কাকা হাতের রামদা আমার হাতে দিয়ে লুঙ্গির গিঁট বাঁধতে গিয়ে বলল—',
  },
  {
    id: 'oshoriri-c8',
    episode: 1,
    pdfPage: 2,
    speaker: 'কালু কাকা',
    isNarration: false,
    delivery: 'হালকা অস্বাভাবিক হাসি মেশানো আত্মবিশ্বাসী কণ্ঠে',
    text: 'বলেছিলাম না, এই তীব্র বর্ষার রাতে কেউ কবর পাহারা দিবে না। গিয়ে দেখ, একেকটা বাড়ির মধ্যে কাঁথা গায়ে দিয়ে ঘুমাচ্ছে। হা হা হা!',
  },
  {
    id: 'oshoriri-c9',
    episode: 1,
    pdfPage: 2,
    speaker: 'রানা',
    isNarration: true,
    delivery: 'ভীত, অস্বস্তিকর অনুভূতিতে',
    text: 'এসব বলেই কালু কাকা হা হা হা করে হেসে উঠলো। কবরস্থানে গভীর রাতে কালু কাকার হাসি খুব অপার্থিব হয়ে বুকের মধ্যে কাঁটার মতো বিঁধতে লাগলো। কালু কাকা আমার হাত থেকে রামদা নিয়ে বলল—',
  },
  {
    id: 'oshoriri-c10',
    episode: 1,
    pdfPage: 2,
    speaker: 'কালু কাকা',
    isNarration: false,
    delivery: 'আশ্বস্ত করার ভঙ্গিতে, ভারী ও রহস্যময় কণ্ঠে',
    text: 'তুই এখানে দাঁড়িয়ে থাক। ভয় পাসনে। এই কাজ আমি এর আগেও একবার গুরুর সাথে করেছি। এই যাবো আর লাশের মুণ্ডু নিয়ে ফিরে আসবো।',
  },
  {
    id: 'oshoriri-c11',
    episode: 1,
    pdfPage: 2,
    speaker: 'রানা',
    isNarration: true,
    delivery: 'একাকিত্ব ও ভয়ের অনুভূতিতে',
    text: 'রাতের কাক কালো অন্ধকার আর তুমুল বৃষ্টির মধ্যে একা একা নির্জন একটা কবরস্থানের পাশে দাঁড়িয়ে কালু কাকার চলে যাওয়া পথের দিকে চেয়ে রইলাম। মাঝেমধ্যে কাক কালো আকাশে বিদ্যুৎ চমকাচ্ছে, সেই আলোতে দেখছিলাম কালু কাকা একটু একটু দূরে সরে যাচ্ছে।',
  },
  // দৃশ্য ৪: অস্বাভাবিক ঘটনা
  {
    id: 'oshoriri-c12',
    episode: 1,
    pdfPage: 3,
    speaker: 'রানা',
    isNarration: true,
    delivery: 'হঠাৎ আতঙ্কিত কণ্ঠে',
    text: 'আশেপাশে কোথাও খুব জোরে একটা বজ্রপাত হলো। অবস্থা এমন যে কিছুক্ষণ নিজের কানে আর কিছু শুনতে পেলাম না। হঠাৎ করে বৃষ্টি থেমে গেলো। কিন্তু আকাশে তখন বিদ্যুৎ চমকাচ্ছে। এমন সময় দেখি কালু কাকা পাশে এসে দাঁড়িয়ে আছে। বিদ্যুৎ চমকানোর আলোতে হঠাৎ কালু কাকাকে দেখে কলিজা হিম হয়ে গেলো।',
  },
  {
    id: 'oshoriri-c13',
    episode: 1,
    pdfPage: 3,
    speaker: 'কালু কাকা',
    isNarration: false,
    delivery: 'কিছুটা বিরক্ত, নিচু ও ভারী কণ্ঠে',
    text: 'তোকে কখন থেকে ডাকছি? শুনতে পাসনি? আয় আমার সাথে আয়।',
  },
  {
    id: 'oshoriri-c14',
    episode: 1,
    pdfPage: 3,
    speaker: 'রানা',
    isNarration: true,
    delivery: 'চাপা আতঙ্কে',
    text: 'চুপিচুপি কালু কাকার পিছনে হাঁটা শুরু করলাম। তারপর হঠাৎ করে কালু কাকাকে থামতে দেখে নিজেও থেমে গেলাম। চোখের সামনে দেখলাম একটা নতুন কবর। চারদিকে বাঁশের বেড়া দেওয়া।',
  },
  // দৃশ্য ৫: কবর খোঁড়া
  {
    id: 'oshoriri-c15',
    episode: 1,
    pdfPage: 3,
    speaker: 'রানা',
    isNarration: true,
    delivery: 'ধীর, গা ছমছমে কণ্ঠে',
    text: 'কালু কাকা আমার পায়ের কাছের মাটিতে রামদা রেখে কবরের বেড়ার একটা বাঁধন খুলে কবরের মাটি সরাতে লাগলো। দু-এক মিনিট পরেই নাকে ভেসে এলো মরা পচা গন্ধ।',
  },
  {
    id: 'oshoriri-c16',
    episode: 1,
    pdfPage: 3,
    speaker: 'কালু কাকা',
    isNarration: false,
    delivery: 'নিচু, সতর্ক স্বরে',
    text: 'নাক চেপে ধর, নাহলে বমি করে ফেলবি।',
  },
  {
    id: 'oshoriri-c17',
    episode: 1,
    pdfPage: 3,
    speaker: 'রানা',
    isNarration: true,
    delivery: 'ভীত, গা ছমছমে বর্ণনায়',
    text: 'আমার গায়ের গেঞ্জি দিয়ে নাক চেপে ধরে বিদ্যুৎ চমকানোর আলোয় কালু কাকার মাটি খোঁড়া দেখতে লাগলাম। একটু পরেই কালু কাকা হাত দিয়ে মড়ার মাথা ধরে উপরে তুলতে লাগলো। কয়েকদিনের মরা, মুখের চামড়া নরম হয়ে খুলে মাথায় এসে জড়ো হলো। মুখে শুধু লেগে আছে গলিত মাংস। কাকা লাশটা উপরে তুলে মাটিতে শুইয়ে দিলো।',
  },
  // দৃশ্য ৬: অশরীরীর আবির্ভাব
  {
    id: 'oshoriri-c18',
    episode: 1,
    pdfPage: 4,
    speaker: 'রানা',
    isNarration: true,
    delivery: 'চরম উত্তেজনা ও আতঙ্কে',
    text: 'তারপর রামদা দিয়ে যেইনা মুণ্ডুতে কোপ দিবে, ঠিক তখনই লাশটা দাঁড়িয়ে কালু কাকার গলা টিপে ধরল! ঠাশ ঠাশ করে চারপাশে অসংখ্য বজ্রপাত পড়তে লাগলো। এই সময় কালু কাকা চিৎকার করে বলে উঠলো—',
  },
  {
    id: 'oshoriri-c19',
    episode: 1,
    pdfPage: 4,
    speaker: 'কালু কাকা',
    isNarration: false,
    delivery: 'আতঙ্কিত, সর্বশক্তি দিয়ে চিৎকার করে, তাড়াহুড়োর কণ্ঠে',
    text: 'রানা! তুই পালিয়ে যা! খবরদার পিছন ফিরে তাকাস না! আমার দিব্যি দিলাম, তুই পালিয়ে যা!',
  },
  {
    id: 'oshoriri-c20',
    episode: 1,
    pdfPage: 4,
    speaker: 'রানা',
    isNarration: true,
    delivery: 'ভয়ে কাঁপা কণ্ঠে',
    text: 'কাকার কথা শুনে হাতের লাঠি ফেলে দিয়ে গ্রামের সীমানার দিকে দৌড় দিলাম। পিছন থেকে শুনতে পেলাম কালু কাকার চিৎকার। সেই সাথে একটা পৈশাচিক হাসি।',
  },
  // দৃশ্য ৭: প্রাণ বাঁচানোর দৌড়
  {
    id: 'oshoriri-c21',
    episode: 1,
    pdfPage: 4,
    speaker: 'রানা',
    isNarration: true,
    delivery: 'দ্রুত, হাঁপাতে হাঁপাতে, চরম আতঙ্কে',
    text: 'মাঠের মধ্যে হাঁটু পানি দিয়ে দৌড়ানোর সময় মনে হচ্ছিল চারপাশ থেকে অসংখ্য অশরীরী আমার দিকে ছুটে আসছিল। বারবার কানে তাদের পানির মধ্যে ছুটে আসার শব্দ ভেসে আসছিল। সেইসাথে কবরস্থানে শোনা সেই অশরীরীর কলিজা হিম করা হাসি। গ্রামের সব থেকে কাছের একটা বাড়ির দরজাতে কয়েকবার ধাক্কা দিয়ে জ্ঞান হারালাম।',
  },
  // দৃশ্য ৮: পরিণতি
  {
    id: 'oshoriri-c22',
    episode: 1,
    pdfPage: 4,
    speaker: 'রানা',
    isNarration: true,
    delivery: 'ক্লান্ত, ভারী ও বিষণ্ণ কণ্ঠে',
    text: 'পরদিন সকালবেলা জ্ঞান ফিরলে শুনলাম—',
  },
  {
    id: 'oshoriri-c23',
    episode: 1,
    pdfPage: 4,
    speaker: 'গ্রামের মানুষ',
    isNarration: false,
    delivery: 'স্বাভাবিক, চাপা বিস্ময়ের কণ্ঠে',
    text: 'কালু কাকা আর নেই। পাশের গ্রামের কবরস্থানে কে যেন রামদা দিয়ে তার মুণ্ডু আলাদা করে দিয়েছে।',
  },
  {
    id: 'oshoriri-c24',
    episode: 1,
    pdfPage: 4,
    speaker: 'রানা',
    isNarration: true,
    delivery: 'তিন সেকেন্ড থেমে খুব ধীরে, গা ছমছমে রহস্যময় কণ্ঠে',
    text: 'অশরীরী।',
  },
];

function estimateSeconds(cues: ScriptCue[]): number {
  const totalChars = cues.reduce((sum, c) => sum + c.text.length, 0);
  return Math.max(60, Math.round(totalChars / 13.0 + cues.length * 0.45));
}

export const OSHORIRI_STORY: AudioStory = {
  id: 'story-oshoriri',
  title: 'অশরীরী',
  author: 'ভৌতিক অডিও ড্রামা',
  subtitle: 'সম্পূর্ণ ভৌতিক অডিও ড্রামা',
  defaultVoice: 'Puck',
  isBuiltIn: true,
  createdAt: '2026-01-04T00:00:00.000Z',
  characterDirections: OSHORIRI_CHARACTER_DIRECTIONS,
  tracks: [
    {
      id: 'oshoriri-ep-01',
      number: 1,
      title: 'অশরীরী — সম্পূর্ণ গল্প',
      subtitle: 'ঝড়ের রাতে কবরস্থান, কালু কাকা ও অশরীরীর আতঙ্ক',
      ambience: 'midnight_sea',
      estimatedSeconds: estimateSeconds(OSHORIRI_CUES),
      cues: OSHORIRI_CUES,
    },
  ],
};
