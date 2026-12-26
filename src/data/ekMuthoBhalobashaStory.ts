import type { AudioStory, VoiceCastProfile } from './madamTypes';

export const EK_MUTHO_BHALOBASHA_VOICE_CAST: VoiceCastProfile[] = [
  {
    "speaker": "বর্ণনা",
    "roleTitle": "প্রধান বর্ণনাকারী (সুমাইয়া / সুমু)",
    "voiceDescription": "তরুণী নারী কণ্ঠ; বর্ণনায় স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত",
    "prebuiltVoice": "Zephyr",
    "gender": "female",
    "styleDirective": "Young Bangladeshi female lead narrator (Sumaiya), natural, lively, warm, and emotionally controlled storytelling"
  },
  {
    "speaker": "নায়িকা",
    "roleTitle": "নায়িকা (সুমাইয়া / সুমু)",
    "voiceDescription": "একই তরুণী কণ্ঠ; সংলাপে একটু বেশি অভিমান ও চঞ্চলতা",
    "prebuiltVoice": "Zephyr",
    "gender": "female",
    "styleDirective": "Young Bangladeshi female heroine (Sumaiya), same voice as narrator, slightly more playful, coy, and expressive in dialogue"
  },
  {
    "speaker": "ইয়াসির",
    "roleTitle": "ইয়াসির",
    "voiceDescription": "তরুণ পুরুষ কণ্ঠ; শান্ত, কোমল ও দুষ্টুমিভরা",
    "prebuiltVoice": "Puck",
    "gender": "male",
    "styleDirective": "Young Bangladeshi male voice, calm, gentle, caring, and playfully teasing"
  },
  {
    "speaker": "মেসেজ",
    "roleTitle": "মেসেজ ও চিরকুট",
    "voiceDescription": "আলাদা নরম স্বর; শান্ত ও মায়াবী মেসেজ পাঠ",
    "prebuiltVoice": "Charon",
    "gender": "male",
    "styleDirective": "Soft, intimate, gentle male voice reading a romantic message or note calmly"
  },
  {
    "speaker": "স্ট্যাটাস",
    "roleTitle": "স্ট্যাটাস",
    "voiceDescription": "নরম, শান্ত ও ভাবপূর্ণ স্বর",
    "prebuiltVoice": "Charon",
    "gender": "male",
    "styleDirective": "Soft, thoughtful, calm male voice reading a social media status"
  },
  {
    "speaker": "শাশুড়ি",
    "roleTitle": "শাশুড়ি",
    "voiceDescription": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল",
    "prebuiltVoice": "Kore",
    "gender": "female",
    "styleDirective": "Middle-aged Bangladeshi female voice, affectionate, lively, warm colloquial rural accent"
  },
  {
    "speaker": "দাদাভাই",
    "roleTitle": "দাদাভাই",
    "voiceDescription": "প্রবীণ পুরুষ কণ্ঠ; স্নেহশীল ও প্রজ্ঞাবান",
    "prebuiltVoice": "Charon",
    "gender": "male",
    "styleDirective": "Elderly Bangladeshi grandfather voice, warm, affectionate, dignified, and reassuring"
  },
  {
    "speaker": "রহিমা",
    "roleTitle": "রহিমা",
    "voiceDescription": "সহজ-সরল ও আন্তরিক নারী কণ্ঠ",
    "prebuiltVoice": "Kore",
    "gender": "female",
    "styleDirective": "Friendly rural Bangladeshi household helper female voice, polite and natural colloquial tone"
  },
  {
    "speaker": "ছোট ভাই",
    "roleTitle": "ছোট ভাই (তালহা)",
    "voiceDescription": "স্বাভাবিক ও চঞ্চল তরুণ পুরুষ কণ্ঠ",
    "prebuiltVoice": "Fenrir",
    "gender": "male",
    "styleDirective": "Young Bangladeshi younger brother voice, natural, casual, and lightly energetic"
  },
  {
    "speaker": "মা",
    "roleTitle": "মা",
    "voiceDescription": "স্নেহশীল মধ্যবয়স্ক নারী কণ্ঠ",
    "prebuiltVoice": "Kore",
    "gender": "female",
    "styleDirective": "Warm, affectionate Bangladeshi mother voice"
  },
  {
    "speaker": "তাসনি",
    "roleTitle": "তাসনি (বান্ধবী)",
    "voiceDescription": "তরুণী বন্ধুসুলভ নারী কণ্ঠ",
    "prebuiltVoice": "Kore",
    "gender": "female",
    "styleDirective": "Young Bangladeshi female best friend voice, casual, curious, and expressive"
  },
  {
    "speaker": "আপু (কাজিন)",
    "roleTitle": "আপু (কাজিন)",
    "voiceDescription": "আন্তরিক ও শান্ত নারী কণ্ঠ",
    "prebuiltVoice": "Kore",
    "gender": "female",
    "styleDirective": "Warm, calm Bangladeshi older female cousin voice giving thoughtful advice"
  }
];

export const EK_MUTHO_BHALOBASHA_STORY: AudioStory = {
  "id": "story-ek-mutho-bhalobasha",
  "title": "এক মুঠো ভালোবাসা",
  "author": "Nilofa Nilo (উম্মে জাবির)",
  "subtitle": "১০ পর্বের অডিও ড্রামা",
  "defaultVoice": "Zephyr",
  "isBuiltIn": true,
  "createdAt": "2026-01-03T00:00:00.000Z",
  "characterDirections": [
    {
      "speaker": "বর্ণনা",
      "gender": "female",
      "prebuiltVoice": "Zephyr",
      "direction": "তরুণী কণ্ঠ; বর্ণনায় স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত"
    },
    {
      "speaker": "বর্ণনাকারী",
      "gender": "female",
      "prebuiltVoice": "Zephyr",
      "direction": "তরুণী কণ্ঠ; বর্ণনায় স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত"
    },
    {
      "speaker": "প্রধান বর্ণনাকারী",
      "gender": "female",
      "prebuiltVoice": "Zephyr",
      "direction": "তরুণী কণ্ঠ; বর্ণনায় স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত"
    },
    {
      "speaker": "নায়িকা",
      "gender": "female",
      "prebuiltVoice": "Zephyr",
      "direction": "একই তরুণী কণ্ঠ; সংলাপে একটু বেশি অভিমান ও চঞ্চলতা"
    },
    {
      "speaker": "নায়িকা",
      "gender": "female",
      "prebuiltVoice": "Zephyr",
      "direction": "একই তরুণী কণ্ঠ; সংলাপে একটু বেশি অভিমান ও চঞ্চলতা"
    },
    {
      "speaker": "ইয়াসির",
      "gender": "male",
      "prebuiltVoice": "Puck",
      "direction": "তরুণ পুরুষ কণ্ঠ; শান্ত, কোমল, দুষ্টুমিভরা"
    },
    {
      "speaker": "ইয়াসির",
      "gender": "male",
      "prebuiltVoice": "Puck",
      "direction": "তরুণ পুরুষ কণ্ঠ; শান্ত, কোমল, দুষ্টুমিভরা"
    },
    {
      "speaker": "শাশুড়ি",
      "gender": "female",
      "prebuiltVoice": "Kore",
      "direction": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান, স্নেহশীল"
    },
    {
      "speaker": "শাশুড়ি",
      "gender": "female",
      "prebuiltVoice": "Kore",
      "direction": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান, স্নেহশীল"
    },
    {
      "speaker": "মেসেজ",
      "gender": "male",
      "prebuiltVoice": "Charon",
      "direction": "আলাদা নরম স্বর; শান্ত ও মায়াবী মেসেজ পাঠ"
    },
    {
      "speaker": "স্ট্যাটাস",
      "gender": "male",
      "prebuiltVoice": "Charon",
      "direction": "নরম, শান্ত ও ভাবপূর্ণ স্বর"
    },
    {
      "speaker": "দাদাভাই",
      "gender": "male",
      "prebuiltVoice": "Charon",
      "direction": "প্রবীণ, স্নেহশীল ও প্রজ্ঞাবান পুরুষ কণ্ঠ"
    },
    {
      "speaker": "রহিমা",
      "gender": "female",
      "prebuiltVoice": "Kore",
      "direction": "সহজ-সরল, আঞ্চলিক ও আন্তরিক নারী কণ্ঠ"
    },
    {
      "speaker": "ছোট ভাই",
      "gender": "male",
      "prebuiltVoice": "Fenrir",
      "direction": "স্বাভাবিক ও চঞ্চল তরুণ পুরুষ কণ্ঠ"
    },
    {
      "speaker": "মা",
      "gender": "female",
      "prebuiltVoice": "Kore",
      "direction": "স্নেহশীল ও আন্তরিক মধ্যবয়স্ক নারী কণ্ঠ"
    },
    {
      "speaker": "তাসনি",
      "gender": "female",
      "prebuiltVoice": "Kore",
      "direction": "তরুণী বন্ধুসুলভ নারী কণ্ঠ"
    },
    {
      "speaker": "আপু (কাজিন)",
      "gender": "female",
      "prebuiltVoice": "Kore",
      "direction": "আন্তরিক ও শান্ত নারী কণ্ঠ"
    }
  ],
  "tracks": [
    {
      "id": "ek-mutho-ep-01",
      "number": 1,
      "title": "পর্ব ০১ — নতুন বউ ও অজানা মেসেজ",
      "subtitle": "বিয়ের রাত, মেসেঞ্জারের মেসেজ ও ইয়াসিরের সাথে প্রথম কথা",
      "ambience": "hotel_night",
      "estimatedSeconds": 434,
      "cues": [
        {
          "id": "ekmutho-ep1-c1",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "মাত্রই শ্বশুর বাড়িতে এসেছি, হঠাৎ করে মেসেঞ্জারে মেসেজ। দেখতে পাচ্ছি না নতুন বউ, চারদিকে মেহেমান, নতুন বউ মোবাইল হাতে ব্যপারটা ভালো দেখায় না। তারউপর যার সাথে আমার বিয়ে হয়েছে মানে আমার হাজবেন্ড, তিনি আমার পাশে নেই। একটু সুযোগ পেয়েছি, দেখে নিলাম মেসেজটা,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep1-c2",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\"তোমাকে খুব সুন্দর লাগছে, গাঢ় মেরুন রঙয়ের শাড়িতে তো তোমাকে দারুণ লাগে\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c3",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি তো অবাক, ইনি কীভাবে আমাকে দেখতে পেলো। চারদিকে দেখতে লাগলাম, না তেমন কাউকেই দেখতে পেলাম না। আমি মেসেজটা দেখে মোবাইল বন্ধ করে দিলাম, কোন রিপ্লাই দিইনি। জিজ্ঞেস করার প্রয়োজনও মনে করিনি। কখনো দিইনি। বিয়েবাড়ির কোলাহল ভালো লাগছে না, অনেক ক্লান্ত। কখন একটু বিশ্রাম নিব সেই চিন্তায় বিভোর। হঠাৎ আবার মেসেজ,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep1-c4",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\" চেহারা এমন মলিন দেখাচ্ছে কেন?\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c5",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "কী আশ্চর্য, ইনি কী আমার বরের পরিচিত কেউ? আমি আঁতকে উঠলাম! যদি বরের পরিচিত হয়, অনেক বড় ঝামেলায় পড়ে যাবো। যখন যে পরিস্থিতি আসবে দেখা যাবে। শুধু শুধু ফালতু চিন্তা করে মেজাজ খারাপ করার কোন মানে হয় না। ফাইনালি সেই ক্ষণ টা আসলো, সবাই আমাদের একা করে দিয়ে চলে গেলো। ওহ হ্যাঁ বলা হয়নি, আমার বরের নাম ইয়াসির। সে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep1-c6",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তুমি তো আধুনিক মানসিকতার মেয়ে, আমাকে বিয়ে করতে রাজি হলে কীভাবে? যদিও হিজাব পরো। কিন্তু তা প্রপার পর্দা হয় না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c7",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "তাই নাকি? তো শুনি কীভাবে প্রপার পর্দা করে? আপনিই বা আমাকে বিয়ে করতে রাজী হলেন কেন? আপনি চাইলেই বিয়ে না করতে পারতেন! আপনি দাঁড়িওয়ালা হুজুর হয়ে একজন আধুনিক মানসিকতার স্মার্ট মেয়েকে বিয়ে করতে রাজী হলেন কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c8",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "সেটা তো তুমি জানোই,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c9",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "না আমি জানি না, আমাকে জানানো হয়নি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c10",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তাহলে তোমার আব্বু থেকেই জেনে নিও।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c11",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "জানার দরকার নেই। জানতে চাই না। আরেকটি কথা কখনো আমার কাছেও আসার চেষ্টা করবেন না। আমাকে ছুঁয়ে দেখারও চেষ্টা করলে অনেক বড় অসুবিধা হয়ে যাবে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c12",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "যাক বাবা, আমি আমার বিয়ে করা বউকে ছুঁতেও পারবো না। এ কেমন শাস্তি!!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c13",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "হ্যাঁ ছুঁতে পারবেন না। আপনি ফ্লোরে ঘুমাবেন আর আমি খাটে। খবরদার খাটে একদম আসবেন না!!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c14",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "সকালে হালকা ঠান্ডা পড়ে তো। হেমন্তের লাস্টে ভালই শীত পড়ে, কতদিন এভাবে ফ্লোরে ঘুমাতে হবে। কয়দিন পরে ঠান্ডায় জমে যাবো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c15",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "এতক্ষণ এত কথা বলতেছি কিন্তু একবারও ইয়াসিরের দিকে তাকায়নি, এমনকি লোকটা কেমন সেটাও জানি না। মনে হলো একটু দেখি, সে দেখতে কেমন!! পরিপূর্ণ দৃষ্টিতে তার দিকে তাকালাম। মন্দ নয়, চাপ দাঁড়ি, জোড়া ভ্রু, চওড়া বুক, উজ্জ্বল শ্যামলা বর্ণ, হাসিটাও চমৎকার। কিন্তু দাঁড়িটা না হলে খুবই ভালো হতো। আবার প্যান্টটাও পরেছে কেমন ক্ষেত মার্কা টাকনুর উপর। সে আমার দিকে তাকানোর সাথে সাথে চোখ নামিয়ে নিলাম। আমাকে তার দিকে তাকাতে দেখে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep1-c16",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ক্ষুধা পেয়েছে? সারাদিন মনে হয় রাগে কিছুই খাওনি। কিছু খাবে? একটু পরে অবশ্য রাতের খাবার খেতে নীচে নামতে হবে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c17",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "না আমি কিচ্ছু খাব না, আমার ক্ষুধা নেই।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c18",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আচ্ছা তাহলে, আমি এশার নামাজটা পড়ে নিই, তুমিও কাপড় চেঞ্জ করে অযু করে আসো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c19",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি কাপড় চেঞ্জ করেছি, কিন্তু অযু করিনি। মুখ হাত ধুয়ে ফেলেছি। তারপর বিছানায় আধশোয়া হয়ে প্রিয় লেখকের গল্প পড়তে লাগলাম। মোবাইলটা এমন হয়ে গেছে, যেন মোবাইল ছাড়া চলেই না। রাতে ঘুমাতে যাওয়ার আগে একবার প্রিয় লেখকের আইডি থেকে ঘুরে আসি, সকালে ঘুম থেকে উঠেই মোবাইল হাতে নিই। যদিও বা তিনি ধর্মীয় গল্প লেখেন, আমি আধুনিক হলেও উনার গল্পগুলো আমাকে বেশ টানে। বেশ ভাল লাগে! উনার অসাধারণ আল্লাহ প্রদত্ত লিখনি। গল্প পড়া শেষ না হতেই ইয়াসির মানে আমার স্বামী বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep1-c20",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "চল ভাত খেয়ে আসি। মাঝরাতে ক্ষুধা লাগবে কিন্তু।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c21",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "না আমি খাব না। নীচেও যাব না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c22",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "লুকিয়ে নিয়ে আসবো?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c23",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "না নিয়ে আসতে হবে না, আমার হাত পা সবই আছে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c24",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ঠিক আছে তাহলে, আমি খেতে যাচ্ছি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c25",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি সেদিকে ভ্রুক্ষেপ না করে গল্প পড়ায় মনযোগ দিলাম। তিনি এসে ফ্লোরে বিছানা করে ঘুমিয়ে পড়লেন। কেউ একবার ভাত খেতে ডাকতেও আসেনি। জানি না সে নীচে গিয়ে সবাইকে কী বলেছে?",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep1-c26",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমিও শুয়ে পড়লাম, কিন্তু ঘুম আসছে না। এত তাড়াতাড়ি কী ঘুম আসে? এই বাড়ির মানুষগুলোও কেমন জানি, ১১ টা বাজার আগেই পুরো বাড়ি মৃত্যুপুরীতে পরিণত। অবশ্য শহরের বাহিরের দিকেই বাড়িটা। কিছুটা গ্রাম গ্রাম ভাবও আছে। শুনেছি আমার বরের বাবা মা গ্রামেই থাকে। গ্রামে বিশাল সম্পদের দেখাশুনা করে। এখানে শুধু ইনিই থাকেন একজন কাজের মানুষসহ। আমার মাথায় আসে না পুরুষ মানুষ কী কাজ করবে!!! অবশ্য ইনার বাবা মা মাঝেমাঝে এসে কিছুদিন থেকে যান।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep1-c27",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সারাদিন কী কী হয়েছে আমার সাথে ভাবতে ভাবতে হঠাৎ ক্ষুধা লেগে উঠলো। কিন্তু কী করবো? নতুন বাড়ি, নতুন বউ, কোথায় কী আছে জানি না। কী খাব? এত রাতে নীচে কীভাবে যাই, নীচে গেলেই কে কী বলবে, যদি কেউ দেখে ফেলে। একবার কী ইয়াসিরকে ডাকবো? না না ডাকবো না উনি তো খেতে বলেছিলেন, আমিই খায়নি আবার উনাকে কীভাবে ডাকবো। আমারও না এত ক্ষুধা লাগে? আস্তে আস্তে উনার পাশে গেলাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep1-c28",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "এই যে শুনছেন? শুনুন? শুনুন না!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c29",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "উফফ বিরক্তিকর এতবার ডাকার পরও কেউ কীভাবে এত এত ঘুমায়। অনেক ডাকাডাকির পর অবশেষে উনি।চোখ তুলে তাকালেন,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep1-c30",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কী হয়েছে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c31",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "না মানে ঘুম আসছে না, ভালো লাগছে না। বই হবে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c32",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কী ধরণের বই?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c33",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "থ্রিলার টাইপের।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c34",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "উনি অন্য রুম থেকে \"সাইমুম ১\" নামে একটা বই এনে দিলেন। বইটা দিয়েই উনি আবার ঘুমাতে চলে যাচ্ছেন। ক্ষুধার কথা বলতে গিয়েও বলতে পারলাম না। উনি আবার নাক ডাকা শুরু করলেন। মোটা মানুষেরাই নাক ডাকে, ইনার ওয়েট তেমন নয় তাও নাক ডাকে? আমি আবার ডাকতে গেলাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep1-c35",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "শুনছেন, এই যে শুনুন!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c36",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "উফ! উঠে না। একটু আধো আধো চোখ খুলেই বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep1-c37",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আবার কী হলো?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c38",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "শার্লক হোমস আছে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c39",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "হু শার্লক হোমস এনে দিলো। আমি উনার দিকে তাকিয়ে আছি,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep1-c40",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কিছু বলবে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c41",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "না মানে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c42",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ক্ষুধা লেগেছে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c43",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "যাক বাবা, কীভাবে যেন বুঝে গেলো! নীচের দিকে তাকিয়েই বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep1-c44",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "হুম,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c45",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আস, নীচে যাই।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c46",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "নীচে গিয়ে, আমি ডাইনিংয়ে বসে আছি, উনি ফ্রিজ থেকে খাবার নিয়ে ওভেনে গরম করে নিয়ে আসলেন, আর আমি গপাগপ খেয়ে যাচ্ছি। লক্ষ্য করলাম উনি তৃপ্তি নিয়ে আমার দিকে তাকিয়ে আছে। মনে মনে বললাম, \"ইনি ধার্মিক হলেও ভালো মানুষ, কেয়ারিং। কিন্তু শুনেছি দাঁড়িওয়ালা হুজুরেরা ভালো হয় না। হয়তো ভালো মানুষের অভিনয় করছে, আমাকে পাওয়ার জন্য\" যাই হোক, এভাবে তাকিয়ে থাকলে কীভাবে খাব? বললাম",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep1-c47",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "এভাবে তাকিয়ে আছেন কেন? আপনি খাবেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c48",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তুমি তো জিজ্ঞেসই করনি আমি খেয়েছি কি না?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c49",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "জিজ্ঞেস করার কী আছে, আপনি তো খাওয়ার জন্যই নীচে এসেছিলেন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c50",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "তিনি কিছু না বলেই মুখটা মলিন করে চুপ হয়ে থাকলেন। কেন জানি না খুব মায়া হলো, বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep1-c51",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "খাননি?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c52",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "এবারও কিছু বললেন না,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep1-c53",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আসুন আপনিও খেয়ে নিন!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c54",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "এবার উনি সহাস্যে প্লেটে খাবার নিলেন, বুঝতে পারলাম সত্যিই উনি খাননি।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep1-c55",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "খাননি কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c56",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আমার মিষ্টি বউটাকে রেখে কীভাবে খাই?!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c57",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "খবরদার আমাকে বউ বলবেন না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c58",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তো বউকে বউ না বলে কী বলবো?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep1-c59",
          "episode": 1,
          "pdfPage": 1,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি আর কথা না বাড়িয়ে চুপচাপ খেয়ে উপরে চলে আসলাম।",
          "isNarration": true
        }
      ]
    },
    {
      "id": "ek-mutho-ep-02",
      "number": 2,
      "title": "পর্ব ০২ — অভিমান ও খুনসুটি",
      "subtitle": "লাল শাড়ি, নীলক্ষেত আইডির স্ট্যাটাস ও সন্দেহ",
      "ambience": "hotel_night",
      "estimatedSeconds": 424,
      "cues": [
        {
          "id": "ekmutho-ep2-c1",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বিয়ের রাতেই আবার মেসেজ,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep2-c2",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\" এত রাত পর্যন্ত জেগে আছ কেন? ঘুমিয়ে পড়। শরীর খারাপ হবে!! সারাদিন মোবাইলে কী কর\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c3",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আজীব আমি তো প্রতিদিনই রাত জাগি, এই বেটা বোধহয় দেখেই না। ইচ্ছে হচ্ছিলো কঠোর করে রিপ্লাই দিতে কিন্তু বরাবরের মতই রিপ্লাই না দিয়ে নিউজফীডে চোখ বুলাচ্ছি। আমার বিবাহিত জীবনে আগুন লাগাতে চাই। বিবাহিত জীবন!! আরে কীসের বিবাহিত জীবন যে বিয়ে আমার ইচ্ছাতেই হয়নি সেখানে আবার কীসের বিবাহিত জীবন!! কিন্তু যাই হোক বিয়ে যখন হয়ে গেছে আমি তো এখন কারো ঘরের বউ। আমি বোধহয় পাগল হয়ে যাচ্ছি, নিজের মনেই কী সব বিড়বিড় করে যাচ্ছি!! কিছুক্ষণ পর সে নীচে থেকে আসলো, বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep2-c4",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তুমি এখনো মোবাইল হাতে বসে আছ? ঘুমিয়ে পড়নি কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c5",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আমি ঘুমালেই আপনার কী? না ঘুমালেই বা কী?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c6",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আজানের আর বেশি বাকি নেই, মা বাবা ফজরের আজানের সাথেই ঘুম থেকে উঠে যায়।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c7",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "তো উনারা উঠলে আমি কী করবো?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c8",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "অন্তত মা বাবা যতদিন আছে প্লিজ ভোরে উঠার চেষ্টা করো। উনারা খুশি হবেন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c9",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বলেই পাশ ফিরে শুয়ে পড়লো, কিন্তু আমার তো এত ভোরে উঠার অভ্যাস নেই। বরং সারারাত জেগে ভোররাতেই আমি ঘুমাই কিন্তু আমার বরের আকুতি ভরা কথাটা কেন জানি মানতে ইচ্ছে হলো। ঘুমাতে চেষ্টা করলাম কিন্তু কিছুতেই ঘুম আসছে না। ভোর রাতের দিকে ওয়াসরুম থেকে আসার সময় লক্ষ্য করলাম ইয়াসির হাত পা সব এক জায়গায় করে জড়সড় হয়ে শুয়ে আছে, বুঝতে পারলাম, ঠান্ডা লাগছে। তার চেহারায় খুব মায়া বেশ কিছুক্ষণ তার দিকে তাকিয়ে থাকলাম। মায়া হলো তাকে দেখে, বিছানায় চাদর ছিলো, একটা চাদর নিয়ে তার গায়ের উপর জড়িয়ে দিলাম।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep2-c10",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি আবার এসে শুয়ে পড়েছি, ইয়াসিরকে নিয়ে ভাবতে ভাবতে কখন ঘুম চলে আসলো বুঝতেই পারিনি। জানালা দিয়ে আলো এসে ডাইরেক্ট আমার চোখে এসে পড়লো। হঠাৎ ঘুম ভেঙেই, খুব বিরক্ত লাগলো। উফফ! এই বাড়ির লোকগুলো জানালার পর্দাও টেনে দেয় না। কেমন জানি অদ্ভুত!! ওর বিছানার দিকে তাকাতেই লক্ষ্য করলাম সে নেই। এতো ভোরে এখনো সূর্যও উঠেনি সে কোথায় গেলো। তাকে না দেখে শুয়া থেকে উঠে গিয়ে দরজার দিকে এগুতেই উনি রুমে ঢুকলেন, মাথায় সাদা টুপি, শুভ্র পাঞ্জাবী। আহ! এতো মায়া লাগছিলো, এত নিস্পাপ চেহারা। বুঝতে পারছি মসজিদে গেছে তাও জিজ্ঞেস করলাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep2-c11",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কোথায় গিয়েছেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c12",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কেন মসজিদে! আমাকে মিস করছিলে বুঝি! আসলে আমি এমনই যে একবার আমার সাথে কথা বলবে সে আমাকে মিস করবেই। তুমি তো পুরো একটি রাত আমার সাথে একই রুমে ছিলে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c13",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "নিজেকে কী মনে করে আল্লাহই জানে, নিজেকে নায়ক ভাবে। আরে এই চেহারা আর দাঁড়ি নিয়ে নায়ক! হেসে দিলাম। বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep2-c14",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "উফ! বাজে কথা বলবেন না। আপনাকে কেন মিস করবো। বুঝতে পারছিলাম না কি করবো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c15",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "মিথ্যা কথা, তুমি আমাকেই খোঁজছিলে, এখনো ফ্রেশ হওনি, সুতরাং ওয়াশরুমে গিয়ে ফ্রেস হবে আর কী।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c16",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "না না, ফ্রেশ হয়ে কী করবো?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c17",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ফ্রেশ হয়ে আমাকে নাস্তা খাইয়ে দিবে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c18",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কী! কী বলেন এসব!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c19",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "হুম, আচ্ছা আগে ফ্রেশ তো হয়ে নাও।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c20",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "ওয়াশরুম থেকে বের হয়ে লক্ষ্য করলাম উনি নেই, আমি কী করবো ভেবে ভেবে রুমের দিকে যাচ্ছিলাম। আজ খুব কড়া লাল রঙয়ের একটা শাড়ি পড়েছি। নীচে গিয়ে দেখলাম, সে সোফায় বসে আছে। শাশুড়ি মা কীচেনে, আমি তার সামনে গিয়ে বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep2-c21",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কীচেনে যাই?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c22",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সে ফিক করে হেসে দিয়ে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep2-c23",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "সেটাও আমার কাছে জিজ্ঞেস করতে হবে? দেখেছ, তুমি আমাকে ছাড়া থাকতে পারবে না। আসলে তুমি আমার সাথে কথা বলতে এসেছ, না? না?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c24",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি কোন উত্তর না দিয়েই কীচেনে চলে গেলাম। শাশুড়ি মা সাথে সাথেই চিল্লাই উঠলো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep2-c25",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "ওমা নতুন বউ এখনো একদিনও হয়নি, রাইনতে চইলা আইছ? ও বউ যাও যাও, আমার পোলার লগে বস।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c26",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "উফ! বিরক্তিকর আবার উনার পাশে গিয়ে বসতে হবে, আর উনি নিজেকে হিরু মনে করা শুরু করে দিবেন। তাও গিয়ে উনার অপজিট চেয়ারে বসলাম। উনার দিকে না তাকিয়ে আবার মোবাইল হাতে নিলাম, আবার মেসেজ,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep2-c27",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\"কী খবর? কী করতেছ?\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c28",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আজ এর একটা বিহিত করেই ছাড়বো। এই পোলা আমারে জ্বালাইয়া ছাড়লো। কিন্তু এটা পোলা? কী মাইয়া? কে জানে। \"নীলক্ষেত \" আইডির নাম। এর আগে যেটা ব্লক করছি সেটা ছিলো, \"গোধূলি লগন\" এর আগেরটা ছিলো 'শ্যামল ছায়া\"”। ছেলেই হবে কোন মেয়ে কেন কোন মেয়েকে এভাবে জ্বালাতন করবে!? আবার ব্লক দিবো, দেখি কয়টা আইডি খুলতে পারে? যতটা থেকেই মেসেজ দিবে সবগুলাকেই ব্লক দিবো। ব্লক করার আগে আইডি থেকে ঘুরে আসলাম, কিছুক্ষণ আগে পোস্ট করছে একটি স্টেটাসে চোখ আটকে গেলো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep2-c29",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "স্ট্যাটাস",
          "delivery": "নরম, আবেগময় ও শান্ত স্বরে পড়া স্ট্যাটাস",
          "text": "\"লাল রঙ আমার খুব প্রিয় ছিলো, আমি ছেলে হয়েও লাল পাঞ্জাবী পরতাম। সবসময় ভাবতাম আমার স্ত্রীকেও সবসময় লাল রঙের জামা পরাবো, সেটা শাড়ি হোক বা থ্রি পিস। কিন্তু যখন থেকেই জেনেছি আমার প্রিয় নবী (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) লাল রং অপছন্দ করতেন তখন থেকেই লাল জামা পড়া ছেড়ে দিয়েছি। প্রিয় নবী (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) এর সবুজ রঙ পছন্দ তখন থেকেই সবুজ রং হয়ে উঠলো আমার প্রিয়\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c30",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "কী অদ্ভুত! মনে হচ্ছে কথা গুলো আমাকেই বলা হচ্ছে। আমিও কড়া লাল শাড়ি পড়ে আছি। খুব আনইজি লাগছিলো, যদিও এত বেশি ধর্ম মানি না। ডেইলি ৩/৪ ওয়াক্ত নামাজও ঠিকমতো পড়া হয় না। কিন্তু তাই বলে প্রিয় নবী (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) কে মানি না তা নয়। নবিজীর প্রতি একটা ঠান ফীল করি, হয়তো মুসলমান হিসেবেই এই আবেগ! আইডিটাকে ব্লক করতে গিয়েও ব্লক করলাম না!! কিন্তু খুব অস্বস্তি লাগছে, এই শাড়িটা না খুলা পর্যন্ত আমি শান্তি পাবনা। সোফা থেকে উঠে রুমে চলে আসলাম। শাড়িটা চেঞ্জ করে নীচে নামতেছি, আবার টুং করে মেসেজ,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep2-c31",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\"তুমি তো বেশ ভালো মেয়ে, আমার কল্পনায়ও ছিলো না, তুমি এতো ভালো\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c32",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "কেন আমাকে ভালো বললো, আমি কী এমন ভালো কাজ করলাম?! হঠাৎ আমার সন্দেহ হলো, এই \"নীলক্ষেত\" এর মালিক ইয়াসির নয় তো? উনার দিকে ভালো করে তাকালাম, না উনার হাতে মোবাইল নেই? উনি মন দিয়ে হাতে কী যেন একটা বই পড়তেছেন। এখান থেকে বুঝতে পারছি না কী বই, কাছে গিয়ে দেখলাম, \"ফেলুদা\"! ওমা আমি অবাক! উনিও রহস্য গল্প ভালোবাসেন? এসব তো আমার পছন্দের বই! ধ্যাত! এখনো পর্যন্ত উনার বুক শেলফটাই দেখলাম না। কী কী বই আছে? তবে বেশ ভালোই লাগছে আমিও বইপোকা, উনিও! টাইম পাস করার প্রচুর উপাদান মজুদ আছে।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep2-c33",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "কিন্তু যতই বইয়ে মনযোগী হোক, আমার উনার প্রতি সন্দেহ টা গেলো না। কিন্তু আমি জানতে চাই মেসেজ দানকারী উনিই কি না। হুম উনি হওয়ার যথেষ্ট সম্ভাবনা। যেদিন উনার সাথে আক্দ হলো, সেদিন থেকেই এইসব মেসেজিং শুরু হয়েছিলো। আমি সোজা উনার পাশে গিয়ে উনার হাতটা ধরে উপরের দিকে মানে রুমের দিকে রওয়ানা দিলাম।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep2-c34",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আরে কী হলো? হাত ধরে টানতে হচ্ছে কেন? আমাকে বললেই তো আমি যাচ্ছি। হু, হু, বুঝতে পারছি আমার হাত ধরতে ইচ্ছে হচ্ছে। রুমে গিয়ে কী করবে? বল না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c35",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "চুপচাপ রুমে চলুন কোন কথা বলবেন না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c36",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কথা বললে বুঝি কেউ শুনে ফেলবে? ঠিক আছে, ঠিক আছে আপনার যাই ইচ্ছা তাই করবেন!!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep2-c37",
          "episode": 2,
          "pdfPage": 2,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "অগ্নি দৃষ্টি দিয়ে একবার তার দিকে তাকিয়েই হাটা দিলাম।",
          "isNarration": true
        }
      ]
    },
    {
      "id": "ek-mutho-ep-03",
      "number": 3,
      "title": "পর্ব ০৩ — সন্দেহ ও ভুল বোঝাবুঝি",
      "subtitle": "গ্লাস ভাঙা, যত্ন ও পুরোনো স্মৃতি",
      "ambience": "hotel_night",
      "estimatedSeconds": 517,
      "cues": [
        {
          "id": "ekmutho-ep3-c1",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বেড রুমে এসে বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c2",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আপনার মোবাইল কোথায়?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c3",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "মানে? আমার মোবাইল দিয়ে কী করবে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c4",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কথা ঘুরাববেন না, মোবাইল কোথায় বলুন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c5",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ওই যে দেখুন, নীচে নামার সময় চার্জে দিয়ে গিয়েছি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c6",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "চার্জে, তার মানে মোবাইল হাতে ছিলো না। তাহলে? এখন ইয়াসিরকে কি বলবো? কেন মোবাইল খোঁজছিলাম জিজ্ঞেস করলে কী বলবো'!!? তাকে সন্দেহ হলো মোবাইল তার হাতেই ছিলো না!! এইসব ভাবতে ভাবতেই সে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c7",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "হু বুঝতে পেরেছি আমাকে পছন্দ হওয়ার সাথে সাথে আমার সব জিনিসকেই ভালোবেসে ফেলেছ, না? এইজন্যই তো আমার মোবাইল চাচ্ছ। হি হি হি",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c8",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "বিরক্তিকর হাসি, আমি টেনশনে মরে যাচ্ছি আর ইনি হেসে যাচ্ছেন। আমার মোবাইলে ব্যালেন্স শেষ হয়ে গিয়েছে তাই আপনার মোবাইল খোঁজছিলাম।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c9",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "জানি, জানি, আমার হাত ধরে, আমার সাথে একা রুমে আসতে ইচ্ছে হচ্ছে, না না? তাই তো আমাকে এভাবে নিয়ে এসেছ। সেটা আমাকে বললেই হলো আমি কোলে করে নিয়ে আসতাম।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c10",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "খবরদার একদম ফাজলামি করবেন না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c11",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "উনার সাথে এসব নিয়ে কথা বলতে বলতে শাশুড়ি মা নাস্তা করার জন্য ডাকতে পাঠালেন।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c12",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আপনার সাথে পরে কথা হবে, এখন নীচে চলুন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c13",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "নাস্তা করার আগে খালি পেটে কুসুম গরম পানিত আমার লেবু. পানি, জিরা পানি খাওয়ার অভ্যাস। লেবু পানি কীচেন থেকে নিয়ে এসে, খাওয়ার আগেই হাত থেকে গ্লাসটা পড়ে যায়। আমি লক্ষ্য করিনি, বুয়া যখন পানি আনছিলো পানি থেকে ধোয়া উঠছিলো। পানি গরম ছিলো। এই আকস্মিকতায় খুব লজ্জা পেয়ে যাই। তাড়াহুড়ো করে ভাঙা গ্লাস নিতে গিয়ে হাত কেটে যায়। শাশুড়ি মা এসব দেখে চিল্লাই উঠে,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c14",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "ও বউ, এ কী হলো! হাত কাইট্রা রক্ত ঝরতাছে! ও ইয়াসির এদিকে আয় তাড়াতাড়ি, বউয়ের হাত দেখ।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c15",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "মায়ের চিৎকারে সে দৌড়ে চলে আসে, বাড়ির সবাই ব্যস্ত হয়ে পড়ে কী করবে? কীভাবে করবে? ইয়াসির ফার্স্টএইড বক্স নিয়ে নিজেই ড্রেসিং করে দিলো। ওমা আমি অবাক! এই খেত মার্কা হুজুরেও এত সুন্দর করে ড্রেসিং করতে পারে!! ড্রেসিং করতে করতেই বকে যাচ্ছে,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c16",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "গ্লাস পড়লো কীভাবে? তো পড়ছে, তাড়াহুড়া করে গ্লাস নেওয়ার কী দরকার? বাড়িতে কি লোক নেই এসব করার। হ্যাঁ হ্যাঁ বুঝতে পারছি, আমার হাত থেকে ড্রেসিং করানোর জন্যই তো এসব করছ! ইচ্ছে করেই হাত কেটেছ, না?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c17",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি রাগে গজগজ করতে করতে ওর দিকে তাকালাম। সে আমার দিকে এক ফলক তাকিয়ে চুপ হয়ে গেলো। ইতিমধ্যে মা টেবিলে খাবার নিয়ে আসলেন। বললেন,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c18",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "আহা, বউয়ের ডাইন হাত কাইট্রা গেছে, এহন খানা কীভাবে খাইবো। কাইল রাতেও বাপের বাড়ির লাইগ্যা কাইন্দা কাইন্দ খাবার খায় নাই। ও ইয়াসির, বাবজান তুই না হয় বউরে খাওয়াই দে। যা বউরে নিয়া রুমে চইলা যা আমি রহিমারে দিয়া খাওয়ন পাঠাইতাছি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c19",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বুঝতে পারলাম এই গ্রামের মানুষগুলো খুব সহজ সরল আন্তরিক। ছেলের বউয়ের উপর শাশুড়িগিরি জিনিসটা নেই বরং মায়ের মমতাই বেশী। বেশ ভালোই লাগলো। ইয়াসির আমাকে নাস্তা খাইয়ে দিচ্ছে আর এটা সেটা বলে আমাকে রাগাচ্ছে।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c20",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আমার হাতে খেতে ইচ্ছে হচ্ছে বললেই তো হতো, মা'কে এত টেনশন দেওয়ার কী দরকার। মা এখন টেনশন করছে। নতুন বউ, বউয়ের বাপের বাড়ি থেকে মেহমান আসলে কি বলবে? মনে করবে বউকে দিয়ে কাজ করিয়েছি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c21",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "না আমার আপনার হাতের খাবার খেতে ইচ্ছে হচ্ছে না। ঠিক আছে আমি নিজেই খাব। বাম হাতে খাব তাও কারো হাতে খাব না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c22",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বকবক করেই যাচ্ছি, করেই যাচ্ছি। সে কিছুক্ষণ আমার দিকে অপলক চোখে তাকিয়ে থাকলো, সেদিকে আমার ভ্রুক্ষেপ নেই, আমি বকর বকর করেই যাচ্ছি। সে হাত দিয়ে আমার মুখটা চেপে ধরে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c23",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "একদম চুপ, কোন কথা বলবে না। আমি যা বলি তাই করবে। আমিই খাইয়ে দিবো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c24",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি জানিতো আমার হাতেই খেতে ইচ্ছে হচ্ছে। তাইতো হাত কেটে ফেলছ.,হু? আমিই খাওয়াই দিব। বলে আবার সেই অসহ্য হাসি। যদিও ওর হাসিটা খুব মিষ্টি। হাসির দিকে তাকিয়েই থাকতে ইচ্ছে করে কিন্তু আমাকে ক্ষেপানোর জন্য হাসিটা আমার অসহ্য লাগে। আহ! সে খাইয়ে দিচ্ছে, আমি অপলক চোখে তার দিকে তাকিয়ে খাচ্ছি। ইশ! সে যদি হুজুর না হতো কী রোমান্টিক মুহূর্ত! সে আমার দিকে তাকিয়ে মিষ্টি মিষ্টি হাসবে, আমি? আমিও। ধ্যাত, কিন্তু ইনি তো হুজুর মানুষ, ইনি এত রোমান্স কীভাবে জানবেন। আর ইনার দিকে কে তাকাচ্ছে? আমার বয়েই গেলো।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c25",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "কথাটা, ভাবা শেষ হয়নি; ইয়াসিরের দিকে তাকাতেই লক্ষ্য করলাম উনি অপলক চোখে আমার দিকে তাকিয়ে আছেন। বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c26",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "এভাবে কী দেখছেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c27",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তুমি যা দেখছিলে,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c28",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "মানে আমি কী দেখছিলাম?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c29",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তুমি এভাবেইতো আমার দিকে তাকিয়ে ছিলে। আর ভাবছিলে আমার বরটা খুব আনরোমান্টিক।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c30",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি অন্যমনস্ক ভাবে উনার দিকে তাকিয়ে ছিলাম, কীভাবে নিজেই বুঝতে পারিনি। কিন্তু ইনি কীভাবে বুঝলেন, আমি এমন কিছু ভাবছিলাম।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c31",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "না না, আমি এমনটা ভুলেও ভাবিনি। আর ভাবলেও কী? হুজুরতো এমনিতেই এমন হয়। হুজুরদের মধ্যে রোমান্স নেই বললেই চলে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c32",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কী রোমান্স কাকে বলে দেখাবো? হুওও, হুওও বুঝতে পেরেছি আমার সাথে রোমান্স করতে মন চাচ্ছে না?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c33",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "মনে মনে ভাবলাম, কী এমন রোমান্স!! এখনো জানতেই পারলাম, ইনি কী করেন? অবশ্য কী আর করবেন!? কোন মসজিদে ইমামতি বা কোন মাদ্রাসার শিক্ষক হবেন!! বাবার টাকা আছে, এতেই চলে যায়। নয়তো ইমামতি করে আর কয় পয়সায় বা ইনকাম করবে। আমি এসব ভাবতেছি আর উনি সাইমুমের একটা পর্ব নিয়ে আসলেন \"ধ্বংস টাওয়ার \"",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c34",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "এটা পড় ভালো লাগবে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c35",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আবার টুং করে মেসেজ,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c36",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\"এই তুমি কী খুব রাগী? রাগ করলে তোমাকে নিশ্চয় খুব মিষ্টি দেখায়। মিষ্টি মেয়েরা রাগ করলেও আরো মিষ্টি হয়ে যায়। তুমি নিশ্চয় জ্যোৎস্নার চেয়ে বেশি মিষ্টি? \"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c37",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সামনে ইয়াসির আছে, মোবাইলটা বালিশের পাশে রেখে বইটা হাতে নিলাম। সে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c38",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আচ্ছা, মোবাইল সারাদিন কী কর? মোবাইলে কী স্পেশাল কেউ আছে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c39",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "থাকলে আপনার কী?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c40",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সে চুপ হয়ে থাকলো, কিছু বললো না। চেয়ারে গিয়ে বসে বসে কি যেন ভাবতেছে। আমি বইটা নিয়ে পড়তে লাগলাম। আবার মোবাইলও হাতে নিলো। বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c41",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কিছু বললেন নাতো? যদি কেউ থাকে আপনার কী?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c42",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আমার সাথে কথা না বলে পারছ না, তাই তো? এটা সেটা বলে, কথা বলতেছ?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c43",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "বাজে কথা বলবেন না? আমার বয়েই গেছে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c44",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "এই যে মুখে তালা লাগালাম আর কিছু বলবো না, হুহ!",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c45",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ওহ বুঝেছি তো, আমি সেধে সেধে কথা বলানোর জন্য চুপ করে আছ। বুঝি বুঝি, আর কিছুই বলতে হবে না। তোমার এই স্বভাবের সাথে আমার পরিচয় আছে! মনে আছে তো, আক্দের পরের দিন যখন আমি তোমাদের বাসায় গিয়েছিলাম, কী করেছিলে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c46",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি তাও কিছু বললাম না। কিন্তু মনে পড়ে গেলো, সেদিন শাশুড়ি মা সহ উনি আমাদের বাসায় গিয়েছিলো। উনি রুমে বসেছিলেন; আর শাশুড়ি মা, আমি আর মা অন্য রুমে গল্প করছিলাম। শাশুড়ি মা হঠাৎ করে আমাকে নিয়ে, উনার ছেলে যে রুমে ছিলো সেখানে গিয়ে বসলেন। কিছুক্ষণ কথা বলার পর শাশুড়ি চলে যাচ্ছিলেন, আমিও উনার সাথে চলে আসছিলাম কিন্তু শাশুড়ি মা আমাকে বসিয়ে দিয়ে চলে আসলেন। আমি তো দাড়িওয়ালা ছেলের সাথে বিয়েতে রাজী ছিলাম না তাই উনার দিকে একবারও না তাকিয়ে মুখ ভার করে বসে আছি। আর আমাকে দেখে সমানে মুচকি হেসে যাচ্ছিলেন, বললেন,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c47",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "সুমু তুমি অনেক সুন্দর,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c48",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আমাকে সুমু ডাকবেন না, সুমু শুধু আমার বাবা মা'ই ডাকবে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c49",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সে আবার হেসে দিয়ে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c50",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তাহলে তো তুমিও বলতে পারবো না, কারণ তোমার পরিবার তোমাকে তুমি ডাকে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c51",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "না, ডাকবেন না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c52",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমার হাতটা ধরে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c53",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "এই যে হাত ধরলাম, অনুমতি ছাড়া। মিষ্টিও খাওয়াবো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c54",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমার মাথায় দুষ্টু বুদ্ধি এলো, বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c55",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "হু খাওয়াবেন, তবে আগে আমি খাওয়াবো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c56",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আমার বউয়ের তো দেখি আমাকে নিজ হাতে খাওয়াতে মন চাচ্ছে, সেটা আগে বলবে না। নাও নাও খাওয়াও।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c57",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বলে মুখটা হা করে আমার দিকে বাড়িয়ে দিলো, এবার আমি কাটা চামচ দিয়ে মিষ্টিসহ একটা গুঁতো দিয়ে দিলাম। উফ! সে ব্যথায় ককিয়ে উঠছিলো। কী যে মজা লাগছিলো। আমি তার অবস্থা দেখে হেসেই যাচ্ছি, হেসেই যাচ্ছি। সে আমার দিকে অপলক চোখে তাকিয়ে থাকলো।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c58",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কী দেখেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c59",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তোমার হাসিটা খুব সুন্দর!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c60",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আপনাকে ব্যথা দিলাম তাও হাসি সুন্দর লাগছে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c61",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ব্যথা ভুলে গিয়েছি মিষ্টি হাসির প্রেমে পড়ে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c62",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "তখন মজা পেলেও এখন কষ্ট লাগতেছে। কেন যে এভাবে ব্যথা দিয়েছিলাম। মনটা হঠাৎ খারাপ হয়ে গেলো। আমার মন খারাপ দেখে সে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep3-c63",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কী ওইদিনের কথা মনে পড়ে মন খারাপ, আমার জন্য। আমাকে ভালোবেসে ফেলেছ তাই না? জানতাম তো, আমাকে ভালো না বেসে পারবেই না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c64",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "না মোঠেও না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c65",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "মনে আছে চলে আসার সময় কী করছিলে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c66",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "মনে থাকবে না কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep3-c67",
          "episode": 3,
          "pdfPage": 3,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বলে ফিক করে হেসে দিলাম। মনে পড়ে গেলো সেদিন চলে আসার সময়ের কথা.",
          "isNarration": true
        }
      ]
    },
    {
      "id": "ek-mutho-ep-04",
      "number": 4,
      "title": "পর্ব ০৪ — বিয়ের গল্প ও বৃষ্টিবিলাস",
      "subtitle": "দাদাভাইয়ের পছন্দ, মেসেজের রহস্য ও বৃষ্টিতে ভেজা",
      "ambience": "shore_dusk",
      "estimatedSeconds": 485,
      "cues": [
        {
          "id": "ekmutho-ep4-c1",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তোমার হাতটা ধরবো?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c2",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমাদের বাসা থেকে চলে যাওয়ার আগ মুহূর্তে যখন সে এভাবে বললো, আমি নতুন বউ হিসেবে আমাকে চুপ করে থাকতে হচ্ছে, তাকে কিছু নিষেধ করতে পারছি না কোনমতেই। অন্য রুমে শাশুড়ি মা আছেন শুনতে পাবেন। রাগে গজগজ করতেছি। কোন জবাব না দিয়ে চুপ হয়ে আছি। আবার ইয়াসিরই বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c3",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ওহ আচ্ছা চুপ থাকা সম্মতির লক্ষণ। সম্মতি দিতে লজ্জা পাচ্ছ!!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c4",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বলে সে কোনমতে হাতটা ধরলো সাথেসাথেই ছোট ভাই নাস্তা নিয়ে আসে।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c5",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "উফস, শালাবাবু একটু পরে আসলে হতো না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c6",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমার হাসি পাচ্ছিলো। কিন্তু আবার চুপ হয়ে থাকলাম।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c7",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "হাত তো ধরতে পারিনি, ধরবো কিন্তু! শুধু হাত আর কিছুই না!!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c8",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি চোখ তুলে তাকালাম। সে আবার হালকা করে আমার হাত নিজের হাতে নিলো আবার ছোট ভাই চা নিয়ে আসলো।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c9",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ইশ, শালাবাবু আমি কিছু খাবো না তো। তোমার কষ্ট হচ্ছে, আমাকে নিয়ে এতো ব্যস্ত হয়ো না। আর কিচ্ছু এনো না প্লিজ।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c10",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সে চা খেয়ে আবার, অমনিতেই ওর মা ডাকলো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c11",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "ইয়াসির, বাবা চল বাসায় যাই। অনেক রাত হয়ে গেছে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c12",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ঠিক আছে মা।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c13",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "তার অবস্থা দেখে আমার অটোমেটিক মুচকি হাসি চলে আসলো। আমি চোখ বন্ধ করে জোরে একটা শ্বাস নিলাম, বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c14",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "হাফ ছেড়ে বাঁচলাম।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c15",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সে মনটা খারাপ করে,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c16",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ধ্যাত!: আজ ভাগ্যটাই খারাপ। শুধু হাতটাই তো ধরতে চেয়েছিলাম, এই এতটুকু চাওয়াও পূরণ হলো না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c17",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি এদিনের এসব কিছু ভেবে মুচকি মুচকি হাসছিলাম। সে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c18",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কী এখনো কী আমার কাছ থেকে দূরে থাকতে চাও? আমাকে অপছন্দের কারণ কী শুধু দাড়ি? না আমার চলাফেরা হুজুরের মতো বলেই।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c19",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "জানো? তোমার সাথে আমার বিয়েটা আল্লাহর স্পেশাল রহমতের ফসল।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c20",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c21",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "জানি না, তবে বিয়েটা খুব অদ্ভুতভাবে ঠিক হয়েছে। যেটা কেউ ভাবতেও পারবে না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c22",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "হঠাৎ করেই ওকে অপছন্দ হওয়ার কথা ভুলে গেলাম, বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c23",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আপনার কথা দাদাভাই প্রায় প্রতিদিন বলতেন, মসজিদ থেকে এসেই বলতেন,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c24",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "দাদাভাই",
          "delivery": "প্রবীণ, স্নেহময় ও দৃঢ় পুরুষ কণ্ঠ",
          "text": "\" ইয়াসির নামের ছেলেটা এতো অমায়িক, এতো ভদ্র, দ্বীনদার, প্রাণটা ভরে যায়।\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c25",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি কখনোই কিছু বলতাম না। কোথাকার, কোন ছেলে, দাদাভাইয়ের সাথে মসজিদে দেখা হয় আমার বলার কি আছে? আপনি কোনদিন মসজিদে না আসলেই দাদাভাই চিন্তা করতো, মাকে বলতো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c26",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "দাদাভাই",
          "delivery": "প্রবীণ, স্নেহময় ও দৃঢ় পুরুষ কণ্ঠ",
          "text": "\" ও বউ, ছেলেটা তো এক ওয়াক্ত নামাজও মিস করে না, আজ কেন আসলো না। ছেলেটা সুস্থ আছে তো? \" দাদাভাই খুব চিন্তিত হতো। সেইবার আপনি যখন টানা তিনদিন মসজিদে আসেননি, উনি চিন্তায় খাওয়াদাওয়া ছেড়ে দিয়েছিলেন। পরে কীভাবে যেন জানতে পারেন আপনি দেশের বাইরে গিয়েছিলেন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c27",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "ওর পরের বারেই তো আপনার নাম্বার নিয়ে এসেছিলেন। আমার কথার মাঝখানেই থামিয়ে দিয়ে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c28",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আর দাদাভাই একদিন আমাকে বললেন,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c29",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "দাদাভাই",
          "delivery": "প্রবীণ, স্নেহময় ও দৃঢ় পুরুষ কণ্ঠ",
          "text": "\"তুমি বিয়ে করছো না কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c30",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি মিষ্টি হেসে বললাম, \" সেটা আমার আব্বা আম্মাকে বলেন! আমার চাওয়াই কিচ্ছু হবে না।\"",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c31",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "এমনিতেই বলেছি কিন্তু দাদাভাই যে আমার কাছে বাসার ঠিকানা নিয়ে সত্যি সত্যি আমাদের বাসায় চলে যাবে ভাবতে পারিনি। আমরা যেহেতু একই এলাকার দাদাভাই আমাদের সম্পর্কে সব জানেন। আসা যাওয়া ছিলো না আর কী!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c32",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তোমার দাদাভাই নিজের নাতির জন্যই যে আমাকে বিয়ের প্রস্তাব দিবে ভাবতেই পারিনি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c33",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আচ্ছা, তোমার দাদাভাই হঠাৎ করে আমাকেই কেন তোমার জন্য পছন্দ করলো?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c34",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি একটু রাগী ভাব নিয়ে বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c35",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "সেটাই তো আমার কষ্টের কারণ। দাদাভাই জানতেন আমার কেমন ছেলে পছন্দ, খুব স্মার্ট, সুদর্শন কিন্তু নামাজী। নামাজি চেয়েছি তাই বলে দাড়িওয়ালা, আনস্মার্ট নয়।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c36",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "একদিন নাকি দাদাভাই মসজিদে সালাম ফিরিয়েছেন অমনিতেই আপনার দিকে চোখ গেলো; হঠাৎ মনে হলো, এই ছেলেটাই আমার সুমাইয়ার জন্য পারফেক্ট। এই ছেলেটাই আমার অভিমানী, জিদ্দি, নরম হৃদয়ের সুমাইয়াকে সঠিকভাবে সামলাতে পারবে। ব্যাস এদিনই আপনাকে বিয়ের কথা বলেছিলেন। মনে মনে বললাম, কত যুদ্ধ করেছি বিয়েটা না করার জন্য কিন্তু বাবা, তিনি তো দাদার উপর কথা বলবেন না। যখন একদমই রাজী হচ্ছিলাম না, শেষে দাদাই বললেন,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c37",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "দাদাভাই",
          "delivery": "প্রবীণ, স্নেহময় ও দৃঢ় পুরুষ কণ্ঠ",
          "text": "তুই আমার কথাটা রাখ, অন্তত ঠকবি না। জীবনে সুখী হবি। একদিন নিজেই বলবি, \"দাদাভাই, তোমার প্রতি কৃতজ্ঞ এমন একটা ছেলেকে আমার জন্য চয়েস করেছ। আমি কথা দিয়েছি এর চেয়ে বড় কথা ছেলেটা সত্যি খুব ভালো। তোর জন্য এর চেয়ে যোগ্য ছেলে আর পাব না\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c38",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "হুম সেদিন দাদার সম্মানের কথা ভেবেছিলাম। দাদা কথা দিয়েছেন, সেটা আমার কাছে অনেক বড় ব্যপার। আমার ভাবনায় ছেদ টেনে ইয়াসির বলে উঠলেন,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c39",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ঠিক ঠিক, দাদা ঠিকই চিনেছেন; আমি একমাত্র আমিই এই ঝাল মরিচিটাকে সামলাতে পারবো। ভালোবাসতে পারবো",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c40",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "এই জিদ্দিটাকে।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c41",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কী আমি ঝাল মরিচ?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c42",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আমি কখন তোমায় ঝাল মরিচ বললাম? তোমার নাম একবারও ধরেছি, বলো?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c43",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "'বলো' শব্দটা শুনার পর কেমন জানি মায়া হচ্ছিলো, বেশ ভালো লাগছিলো। তার দুষ্টুমি গুলো আমাকে প্রতিনিয়তই মুগ্ধ করে। আমি কোন উত্তর না দিয়ে চুপ করে আছি দেখে ইয়াসির মোবাইল নিয়ে বেলকনিতে চলে গেলো। হঠাৎ আবার মোবাইলে মেসেজ,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c44",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\"তুমি জানো? তুমি কত ভালো! তোমার ভেতরে একটা খুব নরম মন আছে যে মনটা কাউকে ভালোবাসতে পারে। গভীর ভালোবাসায় কাছে টানতে পারে। তুমি যেমন মিষ্টি তেমনি তোমার মনটাও। জানো তো? প্রতিদিনই আমি নতুন করে তোমার প্রেমে পড়ি, প্রতিদিন নতুন ভালোবাসি। কীভাবে বলবো বলো, প্রচণ্ড ভালোবাসি!! আমায় একটু ভালোবাসবে? \"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c45",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "মেসেজটা পড়েই রিপ্লাই দিলাম, কে আপনি? আর একটু একটু করে এগিয়ে ইয়াসিরের কাছে বেলকনিতে গেলাম। হাত থেকে মোবাইলটা একপ্রকার ছিনিয়ে নিয়ে নিলাম। ফেইসবুকে ঢুকতেই দেখি তার আইডি \"ইয়াসির বিন আহমদ\" আমি খুব বেশি অবাক হলাম। এই \"নীলক্ষেত \" ইয়াসির ছাড়া অন্য কেউ হতেই পারে না। তাহলে ইয়াসির হলো না কেন? বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c46",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কী করছিলে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c47",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "দেখতেই তো পাচ্ছ, মোবাইল নিয়েছ কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c48",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "১০০ বার নিবো, আপনার সবকিছতেই আমার অধিকার কারণ আপনি আমার,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c49",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ছম হুম বলো, \"আপনি আমার ভালোবাসা\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c50",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কিছুই না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c51",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "কেন জানি না দিন দিন উনার কেয়ার, উনার আমাকে নিয়ে মজা করা, আমাকে ভালোবাসা, সবকিছুই কেমন জানি ভালো লেগে যাচ্ছে। আমি কথা বলার সময় উনি কেমন জানি অপলক চোখে তাকিয়ে থাকেন। বেশ লাগে! সেদিন দেখলাম, আমি আম্মার সাথে ডাইনিং রুমে কী যেন কাজ করছিলাম, পাশাপাশি গল্পও করছিলাম আর উনি জানালা দিয়ে একমনে তাকিয়ে আছেন, জানি না ঠিক কতক্ষণ এভাবে ছিলেন। আমিও না দেখার ভান ধরে ছিলাম, খুব ভালো লাগছিলো!! কিন্তু কেন? মাঝেমাঝে আমি বেশ অবাক হয়ে যাই উনার প্রতি এই ফীলিংস কেন?",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c52",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সেদিন মায়ের বাসায় গিয়েছিলাম, মায়ের বাসা থেকে আসার সময় পুরোটা সময় উনি আমার হাতটা ধরে ছিলেন। আমি এক '/ দুই বার ছাড়াতে চেষ্টা করেছি কিন্তু উনি আরো শক্ত করে ধরে থাকলেন। বললেন,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c53",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "চুপচাপ বসে থাকো,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c54",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "না বসে থাকবো না। আমার হাত ছাড়ন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c55",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "একদম ছাড়বো না, হুম না ছাড়লে কী করবে? যেন আরো বেশি জড়িয়ে ধরি তাই তো হাত ছাড়িয়ে নিতে চাচ্ছ, হু, জানি তো!!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c56",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "হালকা হালকা মেঘ ছিলো, হঠাৎ করে প্রচণ্ড বৃষ্টি হয়ে গেলো। উফফ! প্রচণ্ড ভালোবাসি বৃষ্টিতে ভিজতে। আমি গাড়ি থামাতে বলবো এমনিতেই ইয়াসির নিজেই বললেন,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c57",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "সুমু চলো বৃষ্টিতে ভিজি!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c58",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি এতটাই অবাক হয়েছি কিছুক্ষণ কথা বলতে পারিনি, ইনি বৃষ্টিতে ভিজতে চাচ্ছেন; আমি ঠিক মেনে নিতে পারছি না। যাক এতো চিন্তা করার দরকার নেই, আমি বৃষ্টিতে ভিজবো বলে নেমে গেলাম। ভিজতে ভিজতে কখন উনার হাত ধরে বৃষ্টি বিলাস করছিলাম, বুঝতেই পারিনি। উনি একবার হাতের দিকে, একবার আমার দিকে তাকিয়ে ঝুম বৃষ্টির আনন্দে মেতে উঠেন। উনাকে কী' যে ভালো লাগছিলো! এক অবাক নিষ্পাপ সৌন্দর্য উনার চোখে, মুখে। আমাকে অপার মুগ্ধতায় উনার দিকে তাকিয়ে থাকতে বাধ্য করছিলো।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c59",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কী দেখছ গো?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c60",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "হঠাৎ চমকে উঠে,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep4-c61",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কই কিছু না' তো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c62",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "জানি তো আমাকে দেখছিলে",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c63",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "না একদম না। আচ্ছা, আপনার ফেইসবুক আইডি কয়টা?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c64",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c65",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আহ যেটা বলছি সেটার উত্তর দেন,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c66",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কেন না বললে উত্তর দিবো না, বলো বলো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep4-c67",
          "episode": 4,
          "pdfPage": 4,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "এখন এসব বাদ দাও, যা করছিলে তাই করো না প্লিজ। বাসায় গিয়ে সব কথা হবে।",
          "isNarration": false
        }
      ]
    },
    {
      "id": "ek-mutho-ep-05",
      "number": 5,
      "title": "পর্ব ০৫ — ভালোবাসার ছোঁয়া ও সালাম",
      "subtitle": "গরম ভাপ, সালামের সৌন্দর্য ও শাশুড়ির স্নেহ",
      "ambience": "hotel_night",
      "estimatedSeconds": 430,
      "cues": [
        {
          "id": "ekmutho-ep5-c1",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সেদিন দুইজনে বৃষ্টিতে ভিজে সারা রাস্তা হাঁচি শুরু হয়ে গেলো। একটু পরপরই হাঁচি। ক্লান্ত হয়ে কখন ওর কাঁধে মাথা রেখে দিলাম নিজেই বুঝতে পারিনি। ইয়াসির এক হাত দিয়ে আমার জড়িয়ে নিলো। বাসায় আসার সাথেসাথে আম্মা বলে উঠলেন,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep5-c2",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "আরে ভিজলি কেমনে তোরা? গাড়ি নিয়ে যাসনে কেন? এখন বউ য়ের ঠান্ডা লাগবে তো। কী যে করিস! ফোন দিলি না কেন? গাড়ি পাঠাইয়া দিতাম।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c3",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "না না, গাড়ি নিয়ে গিয়েছিলাম তো, কিন্তু,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c4",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "আচ্ছা কিন্তু বাদ দে, দেখ বউয়ের ঠান্ডা লাইগা গেছে, তুই বউরে মাথা মুছে দে, কাপড় বদলাইয়া ফেল। আমি রহিমারে দিয়ে গরম পানি পাঠাইতাছি। গরম বাস্পের ভাপ নিলে, হাঁচি চইলা যাইবো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c5",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "রুমে এসে ইয়াসির নিজের মাথা মুছার আগে তোয়ালে নিয়ে পরম স্নেহে আস্তে আস্তে আমার মাথা মুছে দিচ্ছে আর আমি তার দিকে তাকিয়ে আছি। একটা মানুষ এতটা কেয়ারিং কীভাবে হয়!? কেন জানি না, বাধা দিতে মন চাচ্ছে না। মন চাচ্ছে, আমি আরো অনেকবার ভিজি, আরো, আরো; সে আমার র চুল মুছে দিক আর আমি তার নিস্পাপ দাড়িওয়ালা সুন্দর চেহারার দিকে তাকিয়ে থাকি। যতক্ষণ ইচ্ছা ততক্ষণ। সেও আমায় দেখুক, শুধু আমায়।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep5-c6",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "অবশ্য, সে তো শুধু আমায় দেখে; অন্য কোন মেয়ের দিকে ফিরেও তাকাই না। কী অদ্ভুত লাগছিলো, বাবার বাড়িতে নতুন জামাই গেছে তাই সব কাজিন সিস্টাররা নতুন দোলাভাইয়ের সাথে দুষ্টুমি করতে চলে আসলো। আর এই ইয়াসির, তাদের দিকে একবারও ফিরে তাকালো না! নীচের দিকে তাকিয়েই তারা যা জিজ্ঞেস করে সব প্রশ্নের উত্তর দিয়ে যাচ্ছিলো। শেষ পর্যন্ত তারা রাগ করেই চলে গেলো।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep5-c7",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "একসময় আমার কাজিন তাসনিকে খুব হিংসে করতাম, ক্লাসের, কলেজের সব ছেলেরা ওর জন্য পাগল ছিলো। কিন্তু কেউ আমার দিকে ফিরে তাকাতো না। এমনকি সবাই দুষ্টুমি করতো সুমুর বিয়ের সময় তাসনিকে লুকিয়ে রাখিও, বরপক্ষ সুমুকে পছন্দ না করে আবার তাসনিকে পছন্দ করে চলে যাবে। মাঝেমাঝে আমার নিজেরও ভয় হতো, যদি আমার হাজবেন্ড তাসনির রুপের প্রেমে পড়ে যায়। কিন্তু এই ধার্মিক ইয়াসির তো তাদের দিকে একবারও ফিরে তাকালো না। বেশ লাগছিলো, আমার ইয়াসিরকে নিয়ে আমার কোন চিন্তাই নেই।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep5-c8",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "নিজে নিজেই লজ্জা পেয়ে গেলাম, ইনি আবার আমার হলো কখন? 'আমার ইয়াসির' কথাটার মধ্যে খুব অধিকার, খুব ভালোলাগা, খুব বেশী মোহ; যা আমাকে লজ্জায় আচ্ছন্ন করে রাখছিলো। অবশ্য দাদাভাই বলেছিলেন, সত্যিকারের দ্বীনদার ছেলেরা যথেষ্ট রোমান্টিক হয়, কারণ তারা প্রিয় নবী (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) এর সুন্নাহ মতো নিজের বিবাহিত জীবনকে সাজায়। আর প্রিয় নবী (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) আর তাঁর স্ত্রীদের কাহিনী পড়লে তো মনটা আনন্দেই ভরে উঠে। তাদের জীবন কত রোমান্সে ভরপুর ছিলো। হুম, হয়তো তাই।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep5-c9",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "কিন্তু যাই হোক আমি বুঝতে পারছি, ধীরেধীরে আমি উনার ভালো মানসিকতার গভীর প্রেমে দেওয়ানা হয়ে যাচ্ছি। সে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep5-c10",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কী ভাবছ? আমার কারণে তোমার এভাবে ঠান্ডা লাগলো, দুঃখিতো। আসলে আমি বৃষ্টিতে ভিজতে ভালোবাসি, তুমিও সাথে আছ; সোনায় সোহাগা। তোমার সাথে বৃষ্টিতে ভিজার লোভ সামলাতে পারিনি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c11",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমাকে ক্ষমা করে,.. সেন্টেন্স শেষ করতে দিইনি, হাত দিয়ে তার মুখ চেপে ধরেছি,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep5-c12",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "ক্ষমা চাইতে হবে না। আমিও বৃষ্টি ভালোবাসি। এই মুহুর্ত গুলো আমার হৃদয়ের সিন্দুকে চিরজীবন বন্দি থাকবে, যেন কখনো হারিয়ে না যায়।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c13",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সে কেমন পরিতৃপ্তি নিয়ে আমার দিকে তাকিয়ে থাকলো! তার চেহারায় এক অন্য রকম শাস্তি। হয়তো জয় করার। আমি লজ্জা পেয়ে আবার খাটে বসে পড়লাম।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep5-c14",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "জমা করে রাখতে হবে না। এইরকম মুহূর্ত আমাদের জীবনে আরো অনেক আসবে ইন শা আল্লাহ। বরং এর চেয়ে বেশী আনন্দের মুহূর্ত আসবে। রাখার জায়গা পাবে না কিন্তু।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c15",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "জায়গা করে নিব বলে দৌড়ে বেলকনিতে চলে গেলাম।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c16",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "এদিকে রহিমা বড় বাটিতে ভরে গরম পানি নিয়ে আসলো।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep5-c17",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "রহিমা",
          "delivery": "সহজ-সরল, আঞ্চলিক ও আন্তরিক নারী কণ্ঠ",
          "text": "ভাইজান, আম্মাই কইলো আপনেরা দুইজনে এই বাটিতে মাথায় তইলা দিয়া গরম ভাপ নেন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c18",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "রহিমা",
          "delivery": "সহজ-সরল, আঞ্চলিক ও আন্তরিক নারী কণ্ঠ",
          "text": "ভাবিরেও আপনের লগে একসাথে ভাপ নিতে কইলো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c19",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ভাবিরে গিয়ে বলো,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c20",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "রহিমা",
          "delivery": "সহজ-সরল, আঞ্চলিক ও আন্তরিক নারী কণ্ঠ",
          "text": "ভাইজান, ভাবি শুনবার পাইছে। আপনে ডাইকা নিয়া আসেন। আমি যাই আম্মাই একলা কাজ করে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c21",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "রহিমা যাওয়ার পর, সে বললো,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c22",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "সুমু শোন,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c23",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি না শুনার ভান করে চুপ করে থাকছি।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep5-c24",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "এ্যাই সুমু শোন না,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c25",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সে কিছুটা বিরক্ত হয়ে যখন, এ্যাই সুমু বলে ডাকে, মনে হয় পৃথিবীর সব সুখ আমার পায়ে লুটোপুটি খাচ্ছে।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep5-c26",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "এতো কেন ডাকছেন,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c27",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "এদিকে এসো, গরম বাস্পের ভাপ দাও হাঁচি চলে যাবে। কথাই বলতে পারছো না এই হাঁচির জন্য।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c28",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "দুইজন একসাথে? এক বাটিতে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c29",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "এবং একই তোয়ালের নিচেও।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c30",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "না হবে না, আলাদা তোয়ালে নিয়ে করো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c31",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "একশ বার হবে,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c32",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বলে সে আমাকে সাথে নিয়ে তোয়ালের নীচে গরম ভাপ নিতে লেগে গেলো। খুব বেশি ভালো লাগছিলো। যদি যুগ যুগান্তর এভাবে কাটিয়ে দিতে পারতাম। বেশ লজ্জা পেয়ে গেলাম। সে ওষুধ নিয়ে এসে সালাম দিয়ে রুমে ঢুকলো। তার মধ্যে একটা জিনিস অবাক লাগে, সে বাসায় ঢুকে একবার সালাম দেয়, আমার রুমে এসে একবার সালাম দেয়। বাবার বাড়িতে যখন গিয়েছিলাম, তখনো ছোট বড় সবাইকে সালাম দিচ্ছিলো, অবশ্য আমার কিছুটা বিরক্তও লাগছিলো। এমনকি আমার ছোট ভাই তালহা থেকে শুনলাম, আজ পর্যন্ত তালহা নাকি ইয়াসিরকে আগে সালাম দিতে পারেনি। আজ মোড ভালো জিজ্ঞেস করতে মন চাইলো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep5-c33",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আচ্ছা, আপনি ছোট বড় সবাইকে সালাম দেন কেন? রুমে এসে আবার আমাকেও সালাম দেন কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c34",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "জানো সুমু? তুমি যখন আমার প্রতি খুব বিরক্ত হতে, নিজেকে বুঝাতাম, আমি ভালোবেসে তোমার মন জয় করবো। তোমার ভালোবাসা পাওয়ার, সংসারে শান্তি আসার সর্বোত্তম পন্থা হলো সালাম।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c35",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "সালামের অর্থ জানো তো?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c36",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "হুম।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c37",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "এই যে এই শান্তি আসার জন্যই সালাম। আর প্রথমে সালাম প্রদানকারী অহংকার থেকে মুক্ত। আর আমি সালাম দেওয়ার পর তুমি যদি সালামের উত্তর না দাও তবে গুনাহগার হবে। মানে সালামের উত্তর দেওয়া ওয়াজিব। সবচেয়ে গুরুত্বপূর্ণ, সালামের মাধ্যমে স্বামী স্ত্রীর মধ্যে ভালোবাসা বেড়ে যায়; যেমন আমাদের মধ্যে বেড়ে গেলো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c38",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আর তাই এই সংসারে এতো এতো শান্তি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c39",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সে অবাক হয়ে আমার দিকে তাকিয়ে থাকলো, মিষ্টি, মায়াভরা হাসি দিয়ে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep5-c40",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আর তুমিও আমায় ভালোবেসে ফেলেছ। হ্যাঁ?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c41",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি কিছুই না বলে আম্মার কাছে চলে গেলাম। আম্মাকে সালাম দিয়ে বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep5-c42",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আম্মা, আজ আমি রান্না করি?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c43",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আম্মা অবাক হয়ে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep5-c44",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "নাবউ, আর কয়দিন পরেই আমি চলে যাবো তখন আমার পোলার খেয়াল রাইখ। আমি যতদিন থাকবো কিছু করতে অইবো না। আমার বিশ্বাস তুমি, ইয়াসিরের স্বচ্ছতার রংয়ে রাঙিয়ে যাবে! কি পারবে তো মা? বলে হাত ধরে ফেললেন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c45",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "হম মা, দোয়া করবেন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c46",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "আমি জানতাম, আল্লাহ আমার ইয়াসিরের জন্য যোগ্য জীবন সাথীই দিবেন। এই যে সালামও শুরু কইরা দিয়েছ। কিন্তু তোমার জ্বর আইতাছে, ইয়াসির এতক্ষণেও তোমার জ্বর বুঝতে পারেনি?!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c47",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "যাও মা তুমি উপরে চইলা যাও।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c48",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বলে আম্মা নিজেই আমাকে নিয়ে রুমে চলে আসলেন। বললেন,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep5-c49",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "বাবজান, বউয়ের শরীরে জ্বর উঠছে। তুই বউরে নীচে পাটাইলি কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep5-c50",
          "episode": 5,
          "pdfPage": 5,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কই দেখি বলে, আমাকে বিছানায় শুয়ে দিলো। আম্মা নীচে চলে গেলেন।",
          "isNarration": false
        }
      ]
    },
    {
      "id": "ek-mutho-ep-06",
      "number": 6,
      "title": "পর্ব ০৬ — জ্বর, যত্ন ও অভিমান",
      "subtitle": "এক প্লেটে খাবার, চার দিনের জ্বর ও জমে থাকা মেসেজ",
      "ambience": "hotel_night",
      "estimatedSeconds": 472,
      "cues": [
        {
          "id": "ekmutho-ep6-c1",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সেদিন একটু একটু করে জ্বর বেড়ে যাচ্ছিলো। আমার ক্লান্তি, শরীরের অবস্থা, কী পরিমাণ জ্বর তা আমাকে বুঝিয়ে দিচ্ছিলো। সেদিন রাতে,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep6-c2",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "সুমু, এই সুমু উঠো খাবার খেতে উঠো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c3",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "না আমি খাবো না, আমার নীচে যেতে ইচ্ছে হচ্ছে না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c4",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "নীচে যেতে হবে না, মা ভাত পাঠিয়ে দিয়েছেন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c5",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "উঠে বসার পর, একই প্লেটে দুইজনের জন্য খাবার নিয়ে ইয়াসির আমাকে খাইয়ে দিচ্ছিলো, আর নিজেও খাচ্ছে।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep6-c6",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "ইয়াসির, এক প্লেটে নিয়েছেন কেন? দুই জনের জন্য দুই প্লেটেই নিতে পারতেন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c7",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "এক প্লেটে খাবার খেলে স্বামী স্ত্রীর মধ্যে ভালোবাসা বেড়ে যায়।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c8",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তুমি তো আমাকে ভালোবাস না। তাই এই সুযোগে এক প্লেটে খাবার খেয়ে আমার প্রতি ভালোবাসা বাড়ে কি না একটু চেষ্টায় আছি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c9",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আমি নিজে খাবো, আমাকে খাইয়ে দিতে হবে না। আমার লজ্জা লাগে তো, এতো বড় মেয়েকে স্বামী খাবার খাইয়ে দিচ্ছে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c10",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "চুপচাপ খেয়ে নাও। এতো লজ্জা কীভাবে আসে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c11",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি খাচ্ছি আর ওর দিকে লুকিয়ে লুকিয়ে একটু একটু দেখতেছি, জীবনে সুখী হওয়ার জন্য, স্মার্ট, হ্যান্ডসাম দিয়ে কী হবে? একজন দ্বীনদার, এতটা কেয়ারিং, নিজের অনুপস্থিতিতে তাকে নিয়ে ভাবতে হয় না; সে যেখানেই যাক আমারই থাকবে এমন একজন স্বামীই যথেষ্ট। এতটা কেয়ার আমি কখনো অন্য কারো থেকে দেখিনি। ওর হাতের প্রতিটি লোকমাতে যেন অমৃত। ছোট বেলায় এমনকি বড় হয়েও মা ভাত খাইয়ে দিলে খুব মজা লাগতো, তাড়াতাড়ি খেয়ে নিতাম। ঠিক ইয়াসিরের খাইয়ে দেওয়া খাবারেও তেমন একটা স্বাদ।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep6-c12",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "খাওয়ার পর ইয়াসির যথারীতি ফ্লোরে বিছানা রেডি করছিলেন, আমার খুব ইচ্ছে হচ্ছে ইয়াসির খাটে ঘুমাবে। আর কতদিন নিজের ঘরে, নিজের রুমে, নিজের খাটটা অন্য কাউকে দিয়ে ফ্লোরে ঘুমাবে?! তিনি এত ভালো কেন? কেন একটি বারও অধিকার নিয়ে বললেন না, \"এই খাট আমার, আর স্ত্রীও আমার; আমি এখানেই ঘুমাবো, আমার স্ত্রীর সাথে, আমার স্ত্রীর পাশে\" খুব অভিমান হচ্ছিলো। কেন অধিকার দেখায় না। নিজের উপর রাগ হচ্ছে, আমি এতো পাষাণ কেন? কেন উনাকে এতোদিন ফ্লোরে ঘুমাতে বাধ্য করেছি?! উনাকে খাটে ডাকতে লজ্জা হচ্ছিলো, নিজের লজ্জাকে এক পাশে রেখে বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep6-c13",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "ফ্লোরে বিছানা করবেন না। এখানে ঘুমান, আমার পাশে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c14",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "না ঘুমাবো না, ফ্লোরে ঘুমানোর অভ্যাস হয়ে গেছে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c15",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বলে বিছানা ঠিক করতে লেগে গেলো! বুঝতে পারলাম, সাহেবের অভিমান হয়েছে।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep6-c16",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "এই শুনুন, উপরে উঠে আসুন। নয়তো আমিও ফ্লোরে ঘুমাবো, বলে দিলাম।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c17",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "ওহ জানি তো খাটে আসবেন না। কারণ আমি ফ্লোরে ঘুমালেই তো আপনি খুশি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c18",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "প্লিজ খাটে চলে আসুন, আমার ভয় করছে, আমার জ্বর বেড়ে যাবে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c19",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "বলছিতো ফ্লোরে ঘুমাতে খুব মজা।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c20",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "তাহলে আমিও আসতেছি,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c21",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বলে উঠে দাঁড়ালাম।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep6-c22",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "এই খবরদার এখানে আসবে না,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c23",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বলে আমাকে শুইয়ে দিলো। আর নিজে মশারি ঠিক করে, বিছানা ঠিক করে নিরাপদ দূরত্বে শুয়ে পড়লো। একটা পুরুষ, একজন স্বামী এতটা ধৈর্যশীল কীভাবে হয়?! আর পারছি না। বলেই দিলাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep6-c24",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "ইয়াসির আপনি এত ভালো কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c25",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আমি ভালো নই। এতটা প্রশংসা কর না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c26",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "যেটা সত্যি সেটাই তো বললাম। আপনি ভালো, ভালো, ভালো। এত ভাব দেখানোর কী দরকার! নিজে ভালো সেটা মেনে নিন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c27",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ভাব দেখাচ্ছি না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c28",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আবু বকর (রাদিয়াল্লাহু আনহু) বর্ণনা করেছেন",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c29",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তিনি বলেন, নবী (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম)-এর সামনে এক ব্যক্তি অপর এক ব্যক্তির প্রশংসা করল। তখন রসূল (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) বললেন, তোমার জন্য আফসোস! তুমি তো তোমার সাথীর গর্দান কেটে ফেললে, তুমি তো তোমার সাথীর গর্দান কেটে ফেললে। তিনি এ কথা কয়েকবার বললেন, অতঃপর তিনি বললেন, তোমাদের কেউ যদি তার ভাইয়ের প্রশংসা করতেই চায় তাহলে তার বলা উচিত, অমুককে আমি এরূপ মনে করি, তবে আল্লাহই তার সম্পর্কে অধিক জানেন। আর আল্লাহর প্রতি সোর্পদ না করে আমি কারো সাফাই পেশ করি না। তার সম্পর্কে ভালো কিছু জানা থাকলে বলবে, আমি তাকে এরূপ এরূপ মনে করি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c30",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "(সহিহ বুখারী, হাদিস নং ২৬৬২)",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c31",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আচ্ছা বুঝলাম। ঠিক আছে আপনি ভালো নই।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c32",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সেদিন রাতে খুব বেশি জ্বর উঠেছিলো, এই জ্বর টানা চার দিন ছিলো। এই ইনি, আমার ইয়াসির, সেদিন থেকে রাত জেগে মাথায় জলপট্টি দেওয়া, গা মুছে দেওয়া, মাথায় পানি দেওয়া, খাবার খাইয়ে দেওয়া সব, সবই তিনি করেছেন। আমি চোখ বন্ধ, আধা হুশ, আধা বেহুঁশের মধ্যেও উনাকে দেখতাম। অতিমাত্রায় জ্বরে প্রলাপ বকতাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep6-c33",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "\"এই যে শুনুন, জ্বর হয়েছে, গা মুছে দেওয়ার বাহানায় ঘন ঘন আমার গায়ে হাত দেবেন না। খবরদার, আমার গায়ে হাত দিলে, অনেক অসুবিধা হয়ে যাবে কিন্তু\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c34",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "ইয়াসির আমার কথায় কান না দিয়ে ওয়াশরুম থেকে তোয়ালে ভিজিয়ে এনে গা মুছে দিতেন। বেশ কয়েকবার জ্বরের মধ্যেই বাধা দিতে চেষ্টা করেছি, উনি ধমক দিয়ে বললেন",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep6-c35",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "\"চুপ করে শুয়ে থাকো। একটা কথাও বলবে না, যা করছি করতে দাও।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c36",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমিও আর কিছু বলার মতো অবস্থায় ছিলাম না। শাশুড়ি মাঝেমাঝে এসে দেখে যান। সেদিন বললেন,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep6-c37",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "মা'রে ভাগ্যগুণে এমন স্বামী আল্লাহ মিলাইয়া দেন। আমার ইয়াসিরকে কষ্ট দিস না। তোকে অনেক ভালোবাসে। নিজে ছেলে বলে কইতাছি না, খুব বড় পূণ্যের কাজের বিনিময়ে আল্লাহ আমাকে এমন সন্তান দিয়েছে। সত্যি আমি ভাগ্যবতী, যাকে এত কষ্ট দিয়েছি, সে আমাকে পরম স্নেহে আগলে রেখেছেন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c38",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "একটু সুস্থ হওয়ার পর বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep6-c39",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আপনি ঘুমান, এতোদিন ঘুমাতে পারেননি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c40",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ঘুমিয়েছি তো, যখন তুমি ঘুমাতে আমিও ঘুমাতাম।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c41",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "তাহলে এখন একটু আমার সাথে ঘুমান আমার খুব ঘুম পাচ্ছে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c42",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আচ্ছা, ম্যাডাম।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c43",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "এতো দুরে নয় জ্বরের সময় যেভাবে আমার হাতটি ধরে ঘুমাতেন। তেমনি ভাবে!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c44",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তো তুমি সব জানো, নিশ্চয় আরো কিছুও জানো জ্বরের সময় কি কি করেছি? সেগুলো করবো কিন্তু",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c45",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বলে সে আমার কাছে আসতে চাচ্ছিলো। আমি দৌড়ে পালাতে চেষ্টা করেও ব্যর্থ হলাম। অনেকদিন মোবাইল হাতে নিইনি। ফেইসবুক লগিং করতেই একগাদা মেসেজ। প্রতিদিন একটা,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep6-c46",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\" তুমি তাড়াতাড়ি ফিরে এসো, তোমায় না দেখলে আমার ভালো লাগে না\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c47",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\" তোমার এ নিস্পাপ চোখের দিকে শুধু তাকিয়ে থাকতে ইচ্ছে করে\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c48",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\"তুমি জানো না, তোমাকে কতটা ভালোবেসে ফেলেছি\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c49",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\" প্লিজ এভাবে চুপ করে থেকো না, সহ্য করতে পারি না। তোমায় খুব বেশি মিস করছি\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c50",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\" প্লিজ তাড়াতাড়ি ফিরে এসো\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c51",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "মোবাইল খোলার সাথেসাথে,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep6-c52",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\"আলহামদুলিল্লাহ \"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c53",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "এই এতগুলা মেসেজ, আমি ২০০% নিশ্চিত ইনি ইয়াসিরই। কিন্তু আমি তাকে কীভাবে জিজ্ঞেস করি? কোন একটা উপায় তো বের করতেই হবে। সেদিন দুপুরে আম্মা রুমে খাবার পাঠিয়ে দিলেন। ইয়াসিরকে বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep6-c54",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আসুন এককসাথে খেয়ে নিই।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c55",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "না আমি খাবো না। খিদে নেই।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c56",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "খিদে নেই মানে কী? আমি জানি তো, এতোদিন ভালো করে খাবার খাননি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c57",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আম্মা আমাকে সব বলেছেন, আমিও আবছা আবছা দেখেছি, আম্মাকে জড়িয়ে ধরে কে যেন বলছিলো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep6-c58",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "\"মা, আমার সুমু বিছানায় চোখ বন্ধ করে পড়ে আছে, আর আমি কীভাবে খাবো? আমার গলা দিয়ে খাবার নামবে না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c59",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ও উঠুক, আমার সাথে ঝগড়া করুক, অভিমান করুক তারপরই আমি শান্তি পাবো। ওকে এমন চুপচাপ সহ্য করতে পারি না\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c60",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সে অবাক হয়ে আমার দিকে তাকিয়ে থাকলো!!",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep6-c61",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "এতো অবাক হতে হবে না, আমি তো বেহুঁশ ছিলাম না। আসুন একসাথে খেয়ে নিই।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c62",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আম্মা বলেছেন কাল চলে যাবেন, আম্মার হাতের খাবার অনেকদিন পাবেন না কিন্তু",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c63",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "খাবো না, কেউ কী আমায় যত্ন করে খাইয়ে দিচ্ছে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c64",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "অহ আচ্ছা, এই কথা।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c65",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "লজ্জা পাচ্ছি খুব কিন্তু তাও খাইয়ে দিচ্ছি। এই মুহূর্তগুলো আমার জীবনে বার বার আসুক। আমি খাইয়ে দিচ্ছি আর সে অপলক নয়নে আমার দিকে চেয়ে আছে।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep6-c66",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "এভাবে কী দেখছ? আমার লজ্জা হচ্ছে না বুঝি। চোখ নামাও নয়তো খাইয়ে দিবো না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c67",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আমার বউকে দেখছি, দেখেই থাকবো যুগ যুগান্তর। এতো মিষ্টি বউ না দেখে থাকতে পারছি? বলো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep6-c68",
          "episode": 6,
          "pdfPage": 6,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "প্লিজ চোখ নামিয়ে ফেলুন আমার ভীষণ লজ্জা হচ্ছে।",
          "isNarration": false
        }
      ]
    },
    {
      "id": "ek-mutho-ep-07",
      "number": 7,
      "title": "পর্ব ০৭ — চোখের ভাষায় ভালোবাসা",
      "subtitle": "নীল শাড়ি, বোরখা ও বাবার বাড়ি যাওয়ার প্রস্তুতি",
      "ambience": "shore_dusk",
      "estimatedSeconds": 552,
      "cues": [
        {
          "id": "ekmutho-ep7-c1",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "না, এভাবে তাকিয়ে থাকবেন না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c2",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তাকাবো, তাকাবো, হাজারবার তাকাবো। এতোদিন পর নারী থেকে নিজের দৃষ্টিকে সংযতো করেছি শুধু নিজের বউয়ের সৌন্দর্য অবলোকন করবো বলে। এতো সুন্দর বউ! আর কী লাগে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c3",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "স্বামীর মুখে নিজের প্রশংসা কার না ভালো লাগে!! বেশ ভালো লাগছিলো। যদিও আমি জানি, আমি সুন্দরী নই, শুধু ইয়াসিরের চোখেই আমি সুন্দর। আজ পর্যন্ত কোন প্রেমপত্র পাইনি। আমাকে চুপ থাকতে দেখে সে তার দুই হাত দিয়ে আমাকে ধরে, আমার চোখের দিকে পরিপূর্ণ দৃষ্টি দিয়ে তাকিয়ে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep7-c4",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "জানো সুমু যেদিন তোমায় প্রথম দেখি, জানি না আমার মধ্যে কি হয়েছিলো, কিছুক্ষণ নিজের ভেতর হারিয়ে গিয়েছিলাম। শুধু মনে হচ্ছিলো, হুম এর জন্যই আমি জন্ম জন্মান্তর অপেক্ষা করেছি। সেদিনই তোমাকে ভালোবেসে ফেলেছি। কিন্তু তোমার অস্থির, মলিন মুখের দিকে তাকিয়ে খুব ভয় হচ্ছিলো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c5",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "বার বার মনে হচ্ছিলো তুমি বিয়েতে রাজী নও।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c6",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আমি আল্লাহকে বার বার বলেছি,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c7",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "\" হে আল্লাহ এই মেয়েটি যদি আমার আর আমার পরিবারের দুনিয়া ও আখিরাতের জন্য মঙ্গলের হয় তাহলে তাকে আমার জন্য নির্ধারণ করে দাও\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c8",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "ব্যস কীভাবে যেন বিয়েটা হয়েই গেলো। আমি লজ্জায় তার দিকে তাকাতে পারছিলাম না, চোখ নামিয়ে নিয়েছি। কিন্তু তার শেষের কথাটা বলতে গিয়ে এতটাই আবেগময় হয়ে গিয়েছিলো, আমার খুব ইচ্ছে হচ্ছিলো বলতে আমি তোমাকে ভালোবেসে ফেলেছি, প্রচণ্ড। আমি কিছুই বলিনি, শুধু তার বাদামী চোখের গভীরতায় হারিয়ে গিয়েছিলাম। আমি মেসেজের রহস্য উদ্ধার না করা পর্যন্ত নিজের ভালোবাসা প্রকাশ করতে চাই না। অন্তত নিজের মুখে নয়! সে কী বুঝে না, আমিও তাকে ভালোবাসতে শুরু করেছি?",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep7-c9",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "এসব ভাবতে ভাবতে কতক্ষণ এভাবে দুইজন দুইজনের দিকে তাকিয়ে গভীর থেকে গভীরে হারিয়ে গিয়েছিলাম জানি না। আম্মার ডাকে সম্বিত ফিরে পেলাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep7-c10",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "কীরে বাবজান, তোরা এহনো ভাত খাসনি। এদিকে বউয়ের বাব মাই কল দিয়া কইলো, সবাইরে নিয়া বউয়ের বাবার বাড়িতে দাওয়াতে যাইতে। উঠ, তাড়াতাড়ি রেডী হয়ে নে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c11",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কেন মা, কয়দিন আগেই তো গেলাম। আবার কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c12",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "বেয়াইন কইলো, আমরাও দেশের বাড়ি চইলা যাইবো, আবার কহন দেহা অইবো তার কোন ঠিক নেই, বেয়াই বেয়াইনরে নিয়া একসাথে একবেলা খাইতে পারলে বালা লাগিতো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c13",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আচ্ছা ঠিক আছে মা, তুমি যাও আমরা রেড়ি হয়ে নিচ্ছি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c14",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আম্মা যাওয়ার সময় আমার হাতের দিকে তাকিয়ে মুচকি হেসে চলে গেলেন। আমি ভীষণ লজ্জা পেয়ে গেলাম। হয়তো বুঝতে পেরেছেন আমি উনার ছেলেকে খাইয়ে দিচ্ছিলাম। হয়তো উনিই কিছুটা আনইজি ফীল করেছেন। যদিও এই বাড়ির কাউকেই আদবের বরখেলাপ করতে দেখিনি, এমনকি রহিমাও। অন্যের রুমে আসার আগে দুর থেকে গলা ঝাড়া দিয়ে খবর করে দেন, যে উনি এদিকে আসতেছেন রুমের দরজায় এসেও নক করেন। হয়তো আম্মাও আসার সংকেত দিয়েছিলেন কিন্তু আমরা দুইজন দুইজনের ভালোবাসার মাদকতায় এতটাই মত্ত হয়েছিলাম আম্মার কাশি শুনতে পাইনি।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep7-c15",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আলমারির দিকে তাকিয়ে ভাবছিলাম, কী পরবো? শাড়ি না থ্রি পিস? যেন আমার মনের কথা বুঝে ইয়াসির বললেন,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep7-c16",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "শাড়ি পরো, শাড়িতে তোমায় দারুণ লাগে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c17",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "কিছুটা লাজুক হাসি দিয়ে আবার আলমারির প্রতিটি শাড়ি চুল ছেড়া বিশ্লেষণে লেগে গেলাম, কোন শাড়িটা পড়বো? কোনটা পড়লে আমাকে ভালো লাগবে। সে আরো বেশি ফিদা হয়ে যাবে। উফফ, আমাদের মেয়েদের যত সমস্যা কোথাও যেতে কী পড়বো, কী পড়বো করতে করতেই ছেলেরা কয়েকবার রেডি হয়ে যেতে পারবে। আবার সে'ই বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep7-c18",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "নীল শাড়ীটা পড়ো, বিয়ের তৃতীয় দিন পড়েছিলে। চোখ ফেরাতে পারিনি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c19",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "অহ তাই বুঝি জানালা দিয়ে বার বার আমাকে দেখা হচ্ছিলো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c20",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আরো আরো দেখতে চাচ্ছিলাম, কিন্তু কেউ তো বুঝেও না বুঝার ভান করে থাকে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c21",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমাকে একটু প্রাণ ভরে দেখতেও দেয় না। ওই কাজল টানা চোখ গুলা আমাকে পাগল করে দিচ্ছিলো। আমি কোন উত্তর না দিয়ে তার পছন্দের শাড়ি পরাতে মনযোগ দিলাম। কিন্তু কিছুতেই শাড়ির কুচি ঠিক করতে পারছিলাম না। খুব বিরক্তবোধ করছিলাম। তাকে বলিনি, কিন্তু তাও সে এসে এতো সুন্দর করে আমার শাড়ির কুচি ঠিক করছিলো আমি অবাক না হয়ে পারিনি। শাড়ীর কুচি ঠিক করতে করতে আমার দিকে তার তাকানো আমাকে পাগল করে দিচ্ছিলো। একজন হুজুর, এতটা পাগল প্রেমিক হয়, এতটা কেয়ারিং হয় জানা ছিলো না। আমার এক দুরসম্পর্কের কাজিনের স্বামী হুজুর, কথায় কথায় সে বলছিলো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep7-c22",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "আপু (কাজিন)",
          "delivery": "বড় বোনের মতো আন্তরিক ও শান্ত নারী কণ্ঠ",
          "text": "\" প্রকৃত দ্বীনদার হুজুরদের চেয়ে রোমান্টিক, প্রেমিক স্বামী কেউ হতে পারবে না।কারণ তারা প্রিয় নবী (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) এর সুন্নত মতে জীবন অতিবাহিত করে। আর প্রিয় নবী (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) এর চেয়ে রোমান্টিক স্বামী আর কেউ হতে পারবে না। তারা রোমান্স শুধু স্ত্রীর সাথে করে; তবে কারো সামনে নয়, নিজের বেড রুমে। তাই তোরা ভাবিস হুজুররা আনস্মার্ট, ক্ষেত\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c23",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সেদিন আপুর কথা বিশ্বাস করিনি বা বুঝতে পারিনি কিন্তু আজ খুব ভালো করেই বুঝতে পারি। শাড়ী পড়ার পর সে বোরখা বের করে সুন্দর করে পড়িয়ে দিলো। আমি শাড়ীর উপর হেজাব পড়তে চেয়েছি। কিন্তু সে এত মায়া নিয়ে আমাকে বোরখা পড়িয়ে দিচ্ছিলো মানা করতে পারিনি। বোরখা প্রতিটি বোতাম সে সুন্দর করে ঠিক করে দিলো।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep7-c24",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আচ্ছা ইয়াসির, আমি তো তোমার সাথেই যাচ্ছি আর গাড়িতেও বোরখা পড়তে হবে কেন? নরমালি হিজাব তো পড়লামই।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c25",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "শুনো,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c26",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আল্লাহ বলেন,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c27",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তোমরা স্বগৃহে অবস্থান কর। প্রাচীন জাহিলিয়াতের যুগের নারীদের মত নিজেদের প্রদর্শন করো না।\"সূরা আহযাব-৩৩)",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c28",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "উম্মে সালামা (রাদিয়াল্লাহু আনহা) বর্ণনা করেন, আমি এবং মাইমুনা(রাদিয়াল্লাহু আনহা), রাসুল(সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) এর কাছে উপস্থিত ছিলাম। এমন সময় অন্ধ সাহাবী ইবনে উম্মে মাখতুম (রাদিয়াল্লাহু আনহু) সেখানে আসতে লাগলেন। তখন রাসুল (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) বললেন তোমরা তার থেকে পর্দা করো, আড়ালে চলে যাও। আমি বললাম ইয়া রাসুলুল্লাহ তিনি তো অন্ধ। তিনি তো আমাদের দেখতে পাচ্ছেন না। তখন রাসুল (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) বললেন তোমরাও কি অন্ধ? তোমরা কি তাকে দেখতে পাচ্ছো না? আবু দাউদ ২/৫৬৮)",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c29",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "সুমু আমি তোমাকে প্রচণ্ড ভালোবাসি, আমি তোমার সাথেই জান্নাতে যেতে চাই। প্লিজ আমাকে হেল্প করো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c30",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি তাকে কিছুই বলিনি। আমি ইসলাম সম্পর্কে এতো বেশি জানি না তবে জানতে চাই। যে ইসলামকে মেনে ইয়াসিরের মতো একজন আদর্শ মানুষ হতে পারে; না জানি সেই ইসলাম কতো সুন্দর। আমার চিন্তাযুক্ত চেহারার দিকে তাকিয়ে সে খুব মিষ্টি একটা বড়ি স্প্রে আমার গায়ে লাগিয়ে দিলো, সেটা মিষ্টি হলেও আমার পছন্দ এটা নয়। খুব বিরক্ত হয়ে বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep7-c31",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "উহু, ইয়াসিইইর, এই যে এইটা আমার পছন্দ। বেলি ফুলের সুঘ্রাণের লেডিস পারফিউমই আমি ইউজ করি। এইটা কি দিলে, এটার স্মেল কেউ পাবেও না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c32",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "জানো সুমু, সুগন্ধি নারী-পুরুষকে একে অপরের প্রতি আকর্ষণের এমন একটি মাধ্যম যা অনেকসময় প্রকৃত দ্বীনদার ব্যাক্তিকেও আকৃষ্ট করে। সুতরাং এ বিষয়ে কতটা সতর্ক থাকা দরকার তা একবার ভেবে দেখো প্লিজ। হাদীসে আছে, রাসুল (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) বলেন,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c33",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "“প্রত্যেক চোখ যিনা করে। আর কোন নারী যদি সুগন্ধি ব্যবহার করে কোন মজলিশের পাশ দিয়ে যায় তাহলে সেও নযরের যিনা বা সরাসরি যিনার প্রতি প্রলুব্ধকারী হিসেবে গণ্য হবে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c34",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "(জামেতিরমিযী, হাদীস:২৭৮৬)",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c35",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "কিছুটা ব্যঙ্গ করে বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep7-c36",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কিন্তু,তুমিই তো আমাকে সুগন্ধি লাগিয়ে দিলে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c37",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "এইটা এমন বডি স্প্রে, যেটার ঘ্রাণ তুমি ছাড়া আর কেউ পাবে না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c38",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "ইভেন আমিও পাচ্ছি না এতো কাছে থেকেও। আরেকটু কাছে গিয়ে দেখি পাই কি না। বলে দুষ্টু হাসি দিয়ে আমাকে কাছে টেনে নিচ্ছিলো, আমি দৌড়ে পালাতে পালাতে বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep7-c39",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "ইয়াসির, দেরী হয়ে যাবে। আম্মা অপেক্ষা করছেন, আপনাকে বকা দিবেন কিন্তু।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c40",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "ওমা নীচে নেমে দেখি কেউই নেই, আম্মার রুমে গিয়ে দেখলাম কেউই নেই। আবার সেই টুং করে মেসেজ,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep7-c41",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\" তুমি শুধু আমার, তোমার সবকিছুই আমার। শুধুই আমার। বিশ্বাস করো, আমি নিজেকেও তোমার জন্য পরিপূর্ণ পবিত্র রাখবো। চিরজীবন শুধু তোমার হয়েই থাকবো। শুধুই তোমার\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c42",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "এতো আবেগ, এতো ভালোলাগা, এতো অধিকার মেসেজের প্রতিটি শব্দে। শুধু ইয়াসিরই এমনভাবে বলতে পারে। আম্মার ফোন আসলো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep7-c43",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "বউ, আমরা আইয়া পড়ছি। গাড়ি পৌছাইয়া দিছি, তোমরা তাড়াতাড়ি আইয়া পর। বেয়াইন তোমাগো লাইগা অপেক্ষা করতাছেন",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c44",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আচ্ছা মা, আসছি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c45",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "\"ইয়াসির চলুন, আম্মারা সবাই চলে গেছেন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c46",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ভালোই তো হলো, গাড়ির সময়টাও আমার নিজের মতো করেই পাবো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c47",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "যাহ দুষ্টু! সবসময় দুষ্টুমি ছাড়া আর কিছু নেই।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c48",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আছে তো। বউয়ের প্রতি অফুরন্ত ভালোবাসা।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c49",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "সুমু, চল না একটু দেরী করে যাই।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c50",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "না, একদম না। শুধু দুষ্টুমি করার বাহানা খোঁজে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c51",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "না, দুষ্টুমি করার নয়। ভালোবাসার, বউকে বেশি বেশি ভালোবাসার, ভালোবাসায় ভরিয়ে দেওয়ার বাহানা খুঁজে",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c52",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "হয়েছে, আর ভালোবাসতে হবে না। এখন চলুন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep7-c53",
          "episode": 7,
          "pdfPage": 7,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "গাড়িতেও সারা পথ আমার হাতটা আলতো করে ধরে রেখেছিলো। আমি ছাড়ানোর বৃথা চেষ্টা মোঠেও করিনি। তার হাতের পরশ আমাকে প্রতিটি মুহূর্ত অন্য রকম ভালোলাগায়, ভালোবাসায় সিক্ত করছিলো।",
          "isNarration": true
        }
      ]
    },
    {
      "id": "ek-mutho-ep-08",
      "number": 8,
      "title": "পর্ব ০৮ — বাবার বাড়ি ও সুন্নাহর প্রেম",
      "subtitle": "অর্ধেক কমলা, তাসনির প্রশ্ন ও সংযত দৃষ্টি",
      "ambience": "shore_dusk",
      "estimatedSeconds": 587,
      "cues": [
        {
          "id": "ekmutho-ep8-c1",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বাবার বাড়িতে পৌছতেই মা নানা রকমের খাবার দিয়ে আপ্যায়নে ব্যস্ত হয়ে পড়লো। ইয়াসিরের একটা জিনিস খুব বেশি ভালোলাগলো, সে মাকে, বাবাকেও আমাদের সাথেই টেবিলে খাবারের জন্য বসিয়ে দিলেন, খুব যত্ন করে মা বাবাকে, আমাকে, আম্মাকে, সবাইকে খাবার সার্ভ করছিলো, মনে হচ্ছে আমরা সবাই তার বাড়ির মেহমান। আর নিজে খাবার নিয়ে আমার পাশে বসে মুচকি করে হেসে আস্তে আস্তে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c2",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আমার বউয়ের পাশের জায়গাটা শুধু আমার।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c3",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বলেই আমার হাতটা আলতো করে ধরলো। আমি খুব লজ্জা পাচ্ছিলাম, যদি বাবা এদিকে দেখেন! এই পাগলটা একটুকরো মাংস নিয়ে আস্তে করে আমাকে খাইয়ে দিলো। ইশারায় হা করতে বলার পরও যখন করিনি, গোমড়া মুখ করে অন্য দিকে তাকিয়ে থাকলো। হা করার পর মিষ্টি করে হেসে দিলো। আহ! খাতিলানা হাসি, এতো মায়াবী হাসি হৃদয়ের ভেতরে ছেদ করে আসে। কলিজাটা ধক করে উঠে। ওই হাসিতে জনম জনম হারিয়ে যেতে ইচ্ছে করে। আমাকে পাগল করে! সাধারণত স্বামীরা স্ত্রীদের মায়াবী হাসিতে পাগল হয়ে যায় কিন্তু আমি ওর মায়া ভরা মুখের অপরূপ হাসিতে পাগল হয়ে যাই।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c4",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমাদের বাসায় সবাই যার যার গ্লাসে করে পানি খায়, সবার গ্লাস আলাদা। মেহমানদের জন্যও সবার টেবিলের সামনে আলাদা গ্লাস দেওয়া হলো। কিন্তু লক্ষ্য করলাম, ইয়াসির আমার গ্লাসে যে জায়গায় ঠোঁট লাগিয়ে পানি খেলাম ঠিক সে জায়গায় ঠোঁট লাগিয়ে পানি পান করলো। আমি খুব অবাক হলাম! জিজ্ঞেস না করে পারিনি, বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c5",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "ইয়াসির, আপনাকে তো আলাদা গ্লাস দেওয়া হলো কিন্তু তাও আমার গ্লাসে, আমার ঠোঁট লাগানো জায়গায় ঠোঁট লাগিয়ে পানি খেলেন কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c6",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "খাবার গুলো খুব ঝাল তাই মিষ্টি খেয়ে মুখের ঝাল দূর করার জন্য। তোমার ঠোঁটের মিষ্টি এখানে লেগে আছে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c7",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি খুব লজ্জা পেয়ে গেলাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c8",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "দুষ্টুমি করবেন না প্লিজ, আমাদের বাসায় ঝাল খায় না। সুতরাং খাবার ঝাল হয়নি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c9",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "বলুন না প্লিজ।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c10",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "পরে বলবো। এখন নয়।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c11",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমিও কিছু না বলে চুপ হয়ে থাকলাম। খাবার পরে মা ডেজার্ট আনতে গেলেন আর ইয়াসির টেবিলের নীচে আমার হাতটা ধরে থাকলেন, বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c12",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আমি কোথাও পালিয়া যাবো না তো, এভাবে ধরে থাকতে হবে না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c13",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আহা! আমাকে লুকিয়ে প্রেম করতে দাও, আমার বউয়ের সাথে লুকিয়ে প্রেম করবো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c14",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "বউয়ের সাথে লুকিয়ে হালাল প্রেমে আনন্দ! আহা! আরো আগে কেন তোমায় বিয়ে করলাম না?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c15",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "প্রেম করার সময় কী কোথাও চলে যাচ্ছে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c16",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "বুঝ না কেন, এই সময়টা আর পাবো না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c17",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সে বিশ্রাম নিতে রুমে আসলো সাথে আমি যাইনি। আমি মায়ের সাথে গল্প করছিলাম। আমার ছোট ভাই এসে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c18",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ছোট ভাই",
          "delivery": "চঞ্চল ও স্বাভাবিক কিশোর/তরুণ পুরুষ কণ্ঠ",
          "text": "আপু তোমার ব্যাগে নাকি দোলাভাইয়ের মোবাইল। উনি খোঁজে পাচ্ছেন না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c19",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "উফফ, কেন খোঁজে পাবে না। এই ছোট হাতের ব্যগেও কী মোবাইল খোঁজে পাওয়া যায় না? মা বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c20",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "মা",
          "delivery": "স্নেহশীল ও আন্তরিক মধ্যবয়স্ক নারী কণ্ঠ",
          "text": "যা'তো মা, খোঁজে দিয়ে আই।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c21",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বলে হেসে দিলো। এমন লজ্জা পেলাম। এসে দেখি উনি মোবাইল নিয়ে টিপাটিপি করছেন।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c22",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আপনি না বললেন, মোবাইল পাচ্ছেন না? মোবাইল তো আপনার হাতেই।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c23",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আমি তোমায় খোঁজছিলাম, খোঁজে পাইনি তো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c24",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "উফফ, অসহ্য মা'য়ের কাছে এসেও একটু গল্প করতে দিবে না। সারাদিন বউ, বউ, বউ।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c25",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "জীবনে কখনো কোন মেয়ের দিকে তাকাইনি, কোন মেয়ের প্রেমে পড়িনি। শুধু বউকে দেখবো বলে, শুধু বউয়ের সাথে প্রেম করবো বলে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c26",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আমার বুঝি মা'য়ের সাথে একটু সময় কাটাতে ইচ্ছে করে না?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c27",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আমার বুঝি আমার বউয়ের সাথে সময় কাটাতে ইচ্ছে করে না। ঠিক আছে যাও মা'য়ের সাথে কথা বলো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c28",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বলেই অন্য দিকে মুখ ফিরিয়ে শুয়ে পড়লো। বুঝতে পারলাম, অভিমান করেছে। তার হাতটি ধরে এদিকে ফিরাতেই ছোট ভাই আচার আর ফ্রুট নিয়ে রুমে ঢুকলো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c29",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "ইশ, শালাবাবু সবসময় ভুল টাইমে আপনার এন্ট্রি। একটু দেরী করা যেত না?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c30",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ছোট ভাই",
          "delivery": "চঞ্চল ও স্বাভাবিক কিশোর/তরুণ পুরুষ কণ্ঠ",
          "text": "কী করবো ভাইয়া, মা পাঠালো। বলে চলে গেলো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c31",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "হয়েছে এবার উঠুন। খেয়ে নিন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c32",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "না আমি খাবো না, খাইয়ে দাও।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c33",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "এখানে নয়, কেউ এসে দেখে ফেলবে। আমাদের বাসা তো আর আপনাদের বাড়ির মতো বড় নয়। যা ইচ্ছা করলেই, কেউ দেখবে। রুমের সামনে দিয়েই সবাই এই রুম থেকে ওই রুমে যায়।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c34",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সে এক লাফে উঠে দরজাটা বন্ধ করে দিলো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c35",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "এবার খাইয়ে দাও। আগে আমি দিচ্ছি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c36",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বলে, সে একটা কমলার কোয়া নিয়ে খুব যত্ন করে পরিষ্কার করে আমাকে খাইয়ে দিচ্ছিলো, আমি বড় হা করে পুরোটা নিতেই সে অর্ধেক থেকে নিয়ে নিজে খেয়ে ফেললো। আমি লজ্জা পেয়ে বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c37",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "অর্ধেক করে করে খেতে হবে কেন, পুরোটা আপনি খান, আরেকটা আমি খাব।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c38",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কারণ",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c39",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "হযরত আয়শা (রাদিয়াল্লাহু আনহা) যে গ্লাসে করে পানি পান করতেন, আল্লাহর রাসুল (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) ঠিক প্রিয় সহধর্মিণীর ঠোঁট লাগা অংশে ঠোঁট লাগিয়ে পানি পান করতেন। যখন আয়শা (রাদিয়াল্লাহু আনহা) মাংশ খেতেন, তখন আল্লাহর রাসুল (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) আয়শা (রাদিয়াল্লাহু আনহা) হতে মাংশটা টান দিয়ে নিয়ে নিতেন, এবং ঠিক আয়শা (রাদিয়াল্লাহু আনহা) যেদিকটায় ঠোঁট লাগিয়ে খেয়েছেন, একই স্থান থেকে তিনি (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) ও খাওয়া শুরু করতেন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c40",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "ওহ এইজন্য বুঝি পানিও এভাবে খেয়েছিলেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c41",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আমার বউটাকে ভালোবাসাও হলো। প্রিয় নবী (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) এর সুন্নত পালনের জন্য সওয়াবও হলো। এবার খাইয়ে দাও, নয়তো খাব না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c42",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বলে সে আমার দিকে পরিপূর্ণ দৃষ্টি দিয়ে তাকালো, আবার বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c43",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "প্রিয় নবী (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) এর সুন্নত মতে আরো অনেক সওয়াবের কাজ আছে কিন্তু, করবো, করবো?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c44",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বলেই আমার উত্তরের অপেক্ষা না করে আমার কোলে শুয়ে পড়লো। উফফ খুব লজ্জা পেয়ে বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c45",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "এটাও বুঝি নবী (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) এর সুন্নত? নাকি আপনার ইচ্ছা?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c46",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আলবৎ, প্রিয় নবী (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) এর সুন্নতও, আমার ইচ্ছাও।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c47",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আল্লাহর রাসুল (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) প্রায় সময় উম্মুল মু'মিনীন খাদিজা (রাদিয়াল্লাহু আনহা) এর কোলে মাথা রাখতেন, এবং তাঁর মৃত্যুর পর আয়শা (রাদিয়াল্লাহু আনহা) এর উরুর উপর মাথা রেখে শুতেন। যখন আয়শা (রাদিয়াল্লাহু আনহা) ঋতুবর্তী অবস্থায় উপনীত হতেন, তখন তিনি (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) তাঁর উরুর উপর শুয়ে কোর'আন তিলাওয়াত করতেন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c48",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "এভাবে তাকাবেন না, আমার লজ্জা করে খুব।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c49",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "দেখি লজ্জা কীভাবে করে, বলে কাছে আসছিলো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c50",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি তাকে থামিয়ে দিয়ে একটু দূরে সরে যাওয়ার চেষ্টা করে ব্যর্থ হলাম। সে নিজের কাছে টেনে নিলো। আবার ছোট ভাই দরজা নক করলো, আমি খিল খিল করে হেসে দিলাম। সেও মুচকি হাসি দিয়ে আমাকে ছেড়ে দিলো। দরজা খুলে দেখি আমার বেস্ট ফ্রেন্ড তাসনি এসেছে।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c51",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আসসালামু আলাইকুম, এতক্ষণ তোর আসার সময় হলো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c52",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "তাসনি",
          "delivery": "তরুণী বন্ধুসুলভ নারী কণ্ঠ; কিছুটা বিস্মিত ও কৌতূহলী",
          "text": "বলিস না দুস্ত জ্যামে আটকা পড়েছিলাম। আচ্ছা, চল হুজুর দোলাভাইয়ের সাথে কথা বলে আসি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c53",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "তাসনি",
          "delivery": "তরুণী বন্ধুসুলভ নারী কণ্ঠ; কিছুটা বিস্মিত ও কৌতূহলী",
          "text": "ভাইয়া কেমন আছেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c54",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সে সালাম দিয়ে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c55",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আলহামদুলিল্লাহ, আপনি ভালো তো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c56",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "তাসনি ইয়াসিরের সাথে অনেক কথাই বললো, কিন্তু ইয়াসির একটি বারের জন্যও ওর মুখের দিকে তাকায়নি। এমনকি আমার কাছ থেকেও নিরাপদ দুরত্ব বজায় রাখলো। আমি ভেতরে ভেতরে খুব হাসছিলাম, কিছুটা বিরক্তও হলাম। মেয়েদের প্রতি এতো লজ্জা কেন? ভাবখানা এমন, আমি ভাজা মাছটি উলটে খেতে জানি না। কিন্তু আমার সামনে এতো রোমান্স কোথা থেকে আসে। আমার বান্ধবী যাওয়ার সময় আমাকে আড়ালে ডেকে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c57",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "তাসনি",
          "delivery": "তরুণী বন্ধুসুলভ নারী কণ্ঠ; কিছুটা বিস্মিত ও কৌতূহলী",
          "text": "সুমু তুই এর সাথে কীভাবে সারা জীবন কাতাবি? তুই সবসময় একজন রোমান্টিক হাজবেন্ড চেয়েছিস। কিন্তু ইনি তো নিজের বউয়ের কাছে আসতেও লজ্জা পায়। তোদের মধ্যে আদৌ কী কোন ভালোবাসার সম্পর্ক গড়ে উঠবে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c58",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "তোর বিয়েও যদি হুজুরের সাথে হয় তাহলে বুঝবি হুজুররা কেমন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c59",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "হুজুররা রোমান্টিক, তবে তাদের রোমান্স শুধু বউয়ের সামনে। তারা অন্য কারো সামনে এবং অন্য কারো সাথে রোমান্টিক হয় না। শুধু বউয়ের সামনেই হয়। ও তুই বুঝবি না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c60",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সে এক প্রকার রাগ করেই চলে গেল। রুমে এসে ইয়াসিরকে বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c61",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আমার বান্ধবীর দিকে একবার তাকিয়ে কথা বললে কী এমন ক্ষতি হতো। ও একটু খুশি হতো আর কি?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c62",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "সুমু জানো?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c63",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কোরানে আছে,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c64",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "“মুমিনদেরকে বলুন, তারা যেন তাদের চক্ষুকে অবনত রাখে এবং তাদের লজ্জাস্থানের হিফাযত করে। এটাই তাদের জন্য পবিত্রতম পন্থা। তারা যা করে নিশ্চয় আল্লাহ সে বিষয়ে সম্যক অবহিত। আর মুমিন নারীদের বলুন তারা যেন তাদের চক্ষুকে অবনত রাখে ও তাদের লজ্জাস্থানকে হিফাযত করে। (সূরা নূর-৩০,৩১)",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c65",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "অন্য এক আয়াতে আছে,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c66",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "হে নবীর স্ত্রীগণ! তোমরা অন্য নারীদের মত নও (ইহুদী খৃষ্টান)। তোমরা যদি আল্লাহকে ভয় পাও তবে বিনম্র হয়ে কথা বলনা, যাতে যাদের মাঝে পৌরষত্ব আছে তারা তোমাদের প্রতি আকৃষ্ট হয়। বরং তোমরা স্বাভাবিক কথা বল। এবং তোমরা অবস্থান কর স্বীয় বসবাসের গৃহে। (সূরা আহযাব-৩২)",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c67",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "হাদিসে এসেছে,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c68",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "নবী (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) বলেছেন,\" যখন কোন বেগানা মহিলার উপর হঠাৎ দৃষ্টি পরে যায় তখন সাথে সাথে দৃষ্টি ফিরিয়ে নিবে, দ্বিতীয় বার আর দৃষ্টি দিবেনা কারন প্রথম দৃষ্টি তোমার আর দ্বিতীয় দৃষ্টি শয়তানের।\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c69",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বুঝতে পারছ?",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c70",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তাছাড়া পরনারীর দিকে দৃষ্টি দিলে শয়তান ওই নারীকে আমার চোখে সুন্দর বানিয়ে দিবে। ফলে আমার কাছে নিজের স্ত্রীর চেয়ে অন্য মহিলাকে বেশি ভালো লাগবে। আমাদের মধ্যে অশান্তি শুরু হবে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c71",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "প্রতিনিয়ত ঝগড়া হবে। শয়তান সবচেয়ে বেশি খুশি হয়, স্বামী-স্ত্রীর মধ্যে ঝগড়া লাগিয়ে দিতে পারলে। জানো তো আমি শুধু তোমাকে ভালোবাসতে চাই।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep8-c72",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "মায়ের বাড়ি থেকে আসার সময় আবার মেসেজ,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep8-c73",
          "episode": 8,
          "pdfPage": 8,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\"তুমি কেন বুঝ না, আমি চিরজীবন শুধু তোমাকেই ভালোবাসতে চাই। তোমার চোখের দিকে তাকিয়ে হারিয়ে যেতে চাই। শুধু তোমায় দেখেই আমার চক্ষু শীতল করতে চাই\"",
          "isNarration": false
        }
      ]
    },
    {
      "id": "ek-mutho-ep-09",
      "number": 9,
      "title": "পর্ব ০৯ — সুসংবাদ ও নতুন অতিথি",
      "subtitle": "ঘরের কাজে সহায়তা, গ্রামের বাড়ি ও বাবা হওয়ার খবর",
      "ambience": "hotel_night",
      "estimatedSeconds": 505,
      "cues": [
        {
          "id": "ekmutho-ep9-c1",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "মায়ের বাড়ি থেকে আসার পর আম্মা গ্রামে চলে গেলেন, রহিমাকে রেখে গেলেন। আমি বলেছিলাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c2",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আম্মা, রহিমাকে আপনাদের বেশি দরকার, আমি মেনেজ করতে পারবো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c3",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আম্মা মাথায় হাত বুলিয়ে বললেন,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c4",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "\"না'রে মা, তুই এহনো নয়া বউ, তোর কাজের কোন অভিজ্ঞতা নেই।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c5",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "আমার বাজানরে সামলাবি কেমনে। আমি গ্রামে অন্য কাউরে পাবো। তুই চিন্তা কইর না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c6",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "আমি খুব শীঘ্রই আইবো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c7",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "জানি না, আম্মার প্রতি আমার কী এক অদ্ভুত ভালোলাগায় আচ্ছন্ন করে রেখেছিলেন। উনার এতো আন্তরিকতা, এতো ভালোবাসা আমাকে সারাক্ষণ আম্মার কথা ভাবতে বাধ্য করছিলো। মনে হচ্ছে নিজের মায়ের পর যদি কাউকে ভালোবাসি সে এই শাশুড়ি আম্মা। তিনি আমার প্রতি শাশুড়ি মার মতো কোন আচরণই করেননি। উনার সবকিছুতেই ছিলো মাতৃমমতার চমৎকার উদাহরণ। ইয়াসির ফযরের নামাজের পর কোরান পড়ে কিছুক্ষণ ঘুমায়। আমি নামাজ, কোরান পড়ে রহিমাকে নিয়ে নাস্তা রেড়ি করি। এতোদিন আম্মা ছিলো কোন টেনশন ছিলো না।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c8",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "মা চলে যাওয়ার পর থেকেই লক্ষ্য করলাম, আমি নাস্তা রেডি করে ইয়াসিরকে ঘুম থেকে ডাকতে আসলে, ইয়াসির আগে থেকেই উঠে সুন্দর করে বিছানা গুছিয়ে দিচ্ছে, আর রাতে ঘুমানোর সময় তিনিই বিছানা গুছিয়ে, মশারি টাঙিয়ে দিতেন। আরো বিভিন্ন টুকটাক, এটা সেটা করে দিতো। আমি একদিন অবাক হয়ে তাকিয়ে থাকলাম! সে আমায় দেখে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c9",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কী দেখো গো? এভাবে দেখছ কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c10",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আচ্ছা ইয়াসির, রহিমা থাকার পরও কেন আপনি আমায় হেল্প করেন? বেশির ভাগ পুরুষই তো স্ত্রীকে হেল্প করতে নিজের আত্মসম্মানে লাগে। যে স্বামীরা হেল্প করে তাদের বাদাইম্মা বা বউয়ের গোলাম বলে,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c11",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আচ্ছা যারা এই শব্দটা ইউজ করে, তারা কী প্রিয় নবী (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) এর চেয়ে বেশী উপযুক্ত?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c12",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "মানে বুঝলাম না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c13",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "বলতেছি,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c14",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "হযরত আসওয়াদ (রহিমাহুল্লাহ) বলেন, আমি আয়শা (রাদিয়াল্লাহু আনহা)-কে জিজ্ঞেস করলাম, রাসুলুল্লাহ (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) ঘরে কী কাজ করতেন? তিনি বলেন, রাসূলুল্লাহ (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) ঘরের কাজে ব্যস্ত থাকতেন অর্থাৎ গৃহস্থালির কাজে পরিবার-পরিজনের সহযোগিতায় থাকতেন। যখন নামাজের সময় হতো নামাজে চলে যেতেন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c15",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "বুঝেছি জনাব, আলহামদুলিল্লাহ আমি আপনাকে পেয়েছি",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c16",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "উফফ, হুট করে এসেই পিছনে জড়িয়ে ধরবে, হুট করে এসেই ভালোবাসার পরশ বুলিয়ে দিবে। খুব লজ্জা পেয়ে যাই। আবার কী, যে ভালো লাগতো!",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c17",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "উহু ইয়াসির, আপনি কী করেন? কথায় কথায় এভাবে এমন করেন কেন? লজ্জা করে না বুঝি। রহিমা দেখবে তো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c18",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তুমি জানো? বউকে ভালোবাসার প্রকাশ করতে হয়, এইসব ছোট ছোট বিষয় গুলোতেই সোয়াব হয় এবং স্বামী স্ত্রীর ভালোবাসা আরো গভীর থেকে গভীরতর হয়। রাসুল (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) এর সুন্নত আদায় হয়।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c19",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কারণ",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c20",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "রাসুল (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) প্রায় সময় স্ত্রীদের চুমু খেতেন। তাঁদের সাথে আদর আহ্লাদ করতেন। যখন রাসুলুল্লাহ (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) রোজা রাখতেন, ঠিক তখন তিনি স্ত্রীদের চুমু দিয়েছেন এমন কথাও হাদিসে পাওয়া যায়।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c21",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি খুব লজ্জা পেয়ে বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c22",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আচ্ছা আর বলতে হবে না",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c23",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "কিছুদিন পর গ্রামের বাড়িতে যাই। গ্রামে যাওয়ার পর থেকে কিছুক্ষণ পর পর খুব বমি হচ্ছিলো। ভাবলাম, খাওয়া দাওয়া বেশি হয়ে গেছে তাই হজমে সমস্যা হচ্ছে। কিন্তু এমন এক অবস্থা হচ্ছে ইয়াসিরের গায়ের ঘ্রাণটাও অসহ্য লাগছে। ইয়াসিরের গায়ের ঘ্রাণ আমার কাছে দুনিয়ার সবচেয়ে প্রিয় সুগন্ধি। ও বাসায় আসার সাথে সাথেই অনেক দুর থেকে ঘ্রাণটা আমার নাকে চলে আসে। বুঝতে পারি আমার সাহেব বাসায় এসেছেন।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c24",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "এই মুহুর্তে সেই ঘ্রাণটা অসহ্য মনে হচ্ছে। বেশ কয়েকবার বমি হওয়ার পর ইয়াসির আম্মাকে জানাতে চেয়েছে বার বার কিন্তু আমি নিষেধ করি। শুধু শুধু আম্মা টেনশন করবে। সে খুব ভয় পেয়ে যায়। একটু চেষ্টা করে আমার মাথায় বসে শান্তনা* দেওয়ার জন্য কিন্তু কিছুতেই বসতে পারে না। আমি ঘুমালে হাতটা ধরে থাকে। সে' তো জানে না, আমি ঘুমাইনি। আমি চোখ বন্ধ করে চুপ হয়ে আছি। ওকে একটু সুযোগ দেওয়ার জন্য যেন সে একটু আমার পাশে বসে আমার হাতটা ধরতে পারে। কিন্তু তাও পারলাম না বমি করে দিলাম, প্রচণ্ড বমি।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c25",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "তার কাপড়, বিছানা সব নষ্ট। আমার খুব চিন্তা হলো, সে রাগ করবে না তো। বলেই দিলাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c26",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "ইয়াসির রাগ করেছেন? আমি ধৈর্য ধরতে পারিনি। ওয়াশরুমে যাওয়ার আগেই বমি চলে আসলো। কী করবো?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c27",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কিছুই করতে হবে না, আমি আছি তো। আর মুখটাকে এতো অপরাধী করে রেখেছো কেন? বমি করা কি অপরাধ? পাগলি কোথাকার।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c28",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "বলেই বিছানা পরিষ্কার করলো, নিজে গোসল করে সব কিছু ধুয়ে আসলেন। অথচ বাড়িতে রহিমা আছে কিন্তু তাও রহিমাকে না ডেকে নিজেই সব পরিষ্কার করলেন। আমার ক্লান্ত চেহারা আর সহ্য করতে না পেরে শত নিষেধ সত্ত্বেও আম্মাকে ডেকে নিয়ে আসলেন। আম্মা আমাকে দেখে, সব জানার পর মুচকি হাসি দিয়ে বললেন,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c29",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "\"ইয়াসির যা'তো বাজান, দোকানর থেইক্কা মিষ্টি লইয়া আই। সবাইরে মিষ্টি খাইতে দে আর বউয়ের লাইগা বউয়ের পছন্দের রসমালাই লইয়া আই। তারপর বউরে ডাক্তারের কাছে লইয়া যা\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c30",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "ইয়াসির খানিকটা অবাক আর কিছুটা রাগ করে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c31",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কী যে বলো মা, সুমু বমিতে নিঃশেষ হয়ে যাচ্ছে আর তোমার তাকে রসমালাই খাওয়ানোটাই বেশি হয়ে গেলো। সুমুর রসমালাই খেতে ইচ্ছে হলে, আগে ডাক্তারের কাছে নিয়ে যাবো তারপর রসমালাই।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c32",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আম্মা আবার খিল খিল করে হেসে বললেন,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c33",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "\"বাজান এই সময় এমন বমি একটু আধটু হয়, বউয়ের লাইজ্ঞা আচার নিয়া আসিছ। এখন তো বরইয়ের মৌসুম কাল বাজার থেইক্কা বরই নিয়া আসিছ, বেশি করে আচার বানামু\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c34",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কী বলো মা, আচার খেলে আরো বমি হবে তো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c35",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমিও বুঝতে পেরে মুচকি মুচকি হাসতেছি। ইয়াসির এবার বিরক্ত হয়ে বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c36",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "সুমু এতো বমির পরও তুমিও হাসতেছ। এখানে কি হচ্ছে কেউ কী আমাকে বলবে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c37",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আম্মা আবার হেসে বললেন,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c38",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "\" মা'রে তুইই বল, এই পাগলডারে। আমি তোর শ্বশুরকে দিয়ে মিষ্টি আনাইতাছি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c39",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "সুমু, আমাকে এতো রহস্যের মধ্যে রেখো না প্লিজ, কি হয়েছে বলো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c40",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আরে পাগল এখনো বুঝতে পারছেন না, আপনি বাবা হতে চলেছেন।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c41",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "ইয়াসির চোখ বড় বড় করে, কত বার যে আলহামদুলিল্লাহ বললো জানি না।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c42",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "সুমু তুমি আমাকে জীবনের সবচেয়ে বড় খুশি দিয়েছি আল্লাহর ইচ্ছায়, বলো তুমি কী চাও? তুমি যা চাইবে তাই পাবে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c43",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "সময় হলে চেয়ে নিবো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c44",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "না এখনই চাও, যেটাই চাও সেটাই দিবো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c45",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "দিবেন তো? ভেবে নিন। পরে পস্তাবেন কিন্তু",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c46",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "দেখই না, পস্তাই না খুশি হই।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c47",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আচ্ছা বলবো, এখন আপাতত একটা ছেলে চাই। আমার ছেলের নাম রাখবো \"আম্মার\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c48",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "না আল্লাহ যেটা দেন সেটাতেই আলহামদুলিল্লাহ। কারণ আল্লাহ যেটাই দেন ছেলে বা মেয়ে সেটাতেই অবশ্য আমাদের জন্য মঙ্গল।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c49",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কারণ, আল্লাহ বলেছেন,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c50",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "নভোমণ্ডল ও ভূমণ্ডলের রাজত্ব আল্লাহর জন্য।তিনি যা ইচ্ছা সৃষ্টি করেন,,যাকে ইচ্ছা কন্যা সন্তান এবং যাকে ইচ্ছা পুত্র-সন্তান দান করেন,,অথবা তাদেরকে দান করেন পুত্র ও কন্যা উভয়ই এবং যাকে ইচ্ছা বন্ধ্যা করে দেন।নিশ্চয়ই তিনি সর্বজ্ঞ, ক্ষমতাশীল\"\"---_সূরা শুরা :আয়াত ৪৯-৫০]",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c51",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "তাহলে কন্যা সন্তান বা সন্তান না হওয়ার জন্য আমাদের সমাজ স্ত্রীদের কেন দায়ী করে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c52",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "জানে না বলেই। ওরা জানে না কন্যা সন্তান আল্লাহর পক্ষ থেকে কত বড় নিয়ামত।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c53",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "হুম বুঝেছি,",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c54",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আম্মা খাবার নিয়ে আসলেন, বাদামের হালুয়া আরো অনেক ফ্রুটস। সেই সাথে ফ্রুট জুস। বললেন,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c55",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "শাশুড়ি",
          "delivery": "মধ্যবয়স্ক নারী কণ্ঠ; আঞ্চলিক টান ও স্নেহশীল সুর",
          "text": "\"যা বউরে খাইয়ে দে, বউ বমি কইরা খাহিল হইয়া পড়ছে\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c56",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "ইয়াসির আস্তে করে বললেন,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c57",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "হু হু, আমিই তো খাইয়ে দিবো। এখন তো দুইজনকে খাওয়ানোর দায়িত্ব আমার। কিন্তু আমার রাণী তো আমার কাছে যাওয়াটাও সহ্য করতে পারছে না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c58",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "মা চলে গেলো। আহ! বেচারা ইয়াসির কতই না কষ্ট পাচ্ছে। সে খুব করে চাচ্ছে আমাকে খাইয়ে দিতে। কিন্তু সে'তো কাছেই আসতে পারছে না। মনটাই খারাপ হয়ে গেলো, আবার তাকে ফ্লোরে ঘুমাতে হবে। সোফায় বসা অবস্থায় বললো,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep9-c59",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কী মন খারাপ করেছ কেন? টেনশন করো না আমি তো আছিই।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c60",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কিন্তু ইয়াসির আপনি তো কাছেই আসতে পারছেন না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c61",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "এসব ঠিক হয়ে যাবে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep9-c62",
          "episode": 9,
          "pdfPage": 9,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমার প্রেগন্যান্সি এতো মারাত্মক ছিলো বিছানা থেকে উঠতে পারতাম না, কিচ্ছু খেতে পারতাম না। শুধু স্যালাইনের উপর ছিলাম। প্রায় তিন মাস ইয়াসিরের গায়ের ঘ্রাণ সহ্য করতে পারিনি।",
          "isNarration": true
        }
      ]
    },
    {
      "id": "ek-mutho-ep-10",
      "number": 10,
      "title": "পর্ব ১০ — এক মুঠো ভালোবাসা (শেষ পর্ব)",
      "subtitle": "রজনীগন্ধার রহস্য, নীলক্ষেতের পরিচয় ও কানাডা যাত্রা",
      "ambience": "shore_dusk",
      "estimatedSeconds": 410,
      "cues": [
        {
          "id": "ekmutho-ep10-c1",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "প্রায় তিন মাস পর ইয়াসির একটু একটু করে আমার কাছে আসতে শুরু করেছে। ইতিমধ্যে আম্মাসহ আমরা গ্রাম থেকে চলে এসেছি। সেদিন আবার মেসেজ আসলো, খুব সুন্দর মেসেজ,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep10-c2",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\"মানুষের জীবনটা বড়ই অদ্ভুত! জীবনের কোন এক গতিতে এসে কখন, কাকে, কীভাবে ভালো লেগে যায় বুঝে উঠতেই পারি না। সেই ভালোলাগা নীল জ্যোৎস্নাকে হার মানায়, হার মানায় উড়ন্ত প্রজাপতির সৌন্দর্যকে! ভালোবাসায় অপছন্দকে! ভালোলাগায় ভয়ঙ্কর গভীর রাতের নিস্তব্ধতাকে! কখনো জ্বলমলে রৌদ্রোজ্জ্বল ভোরকেও বিরক্তিতে ঢেকে দেয়! বিরক্তি আসে ঝুম বৃষ্টিতে প্রকৃতির ঝঙ্কার যখন শুধু বৃষ্টির শব্দই শুনা যায়। ভালোলাগা, ভালোবাসায় সব কিছু বদলে যায়, একদম সবই! ভালোবাসি, ভালোবাসি\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c3",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "মেসেজটা পড়েই হঠাৎ করেই মাথায় আসলো এইসবইতো আমার আর ইয়াসিরের সাথে হচ্ছে বিয়ের পর থেকে। আমরা একে অপরের ভালোলাগা, মন্দলাগাকে এভাবে নিজেদের সত্ত্বার সাথে মিশিয়ে নিয়েছি। আসলে মিশিয়ে নিয়েছি বললে ভুল হবে, মিশে গেছে আপনা আপনিই! যেমনভাবে ইয়াসিরের আমার ভালোলাগাকে নিজের ভালোলাগার রুপান্তরিত হয়েছে। আমারও ইয়াসিরের মন্দলাগা গুলো নিজের অপছন্দে রুপান্তরিত হয়েছে। এই নীলক্ষেত তো অবশ্যই ইয়াসির! কিন্তু আমি উনার মুখ থেকেই শুনতে চাই। আমিও রিপ্লাই দিলাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep10-c4",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কে আপনি? কেন আমার সাথে লুকোচুরি খেলছেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c5",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "তুমি কী সত্যি বুঝ না, আমি কে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c6",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "বুঝতে চাই, জানতে চাই!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c7",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "মেসেজটা ভালো করে পড়, বুঝতে পারবে, জানতে পারবে! মেসেজেই আছে আমি কে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c8",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "মেসেজের এত জটিল ভাষা আমি বুঝতে চাই না। আমি আপনার কাছ থেকেই জানতে চাই, আপনি কে?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c9",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "খাটের সাইড ড্রয়ার খোল, কিছু একটা পাবে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c10",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "সাইড ড্রয়ার খুলে একগুচ্ছ রজনীগন্ধা! সাথে একটা খাম। হাতে নিয়েই হৃদস্পন্দন দ্বিগুণ, তিনগুণ হারে বেড়ে যেতে লাগলো। খামে একটা চিরকুট,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep10-c11",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\"ভালোবাসি তোমায়, যেমনভাবে তুমি ভালোবাসতে রজনীগন্ধাকে। রজনীগন্ধার প্রতিটি স্টিক সুন্দর, যদি একগুচ্ছ এক সাথে নেওয়া এই সৌন্দর্য সবকিছুকেই হার মানায়। যেমন তুমি, আমি আলাদাভাবে সুন্দর কিন্তু আমরা দুইজন মিলে পরিপূর্ণ, দ্বীনের পরিপূর্ণতা। এই পরিপূর্নতা সৌন্দর্য পৃথিবীর সব সৌন্দর্যকে হার মানায়। তোমার ভালোলাগা তোমার জন্য অধীর আগ্রহে অপেক্ষায়!!!!\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c12",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "হ্যাঁ, রজনীগন্ধা আমার প্রিয় ফুল! আমি চেয়েছিলাম বাসর রাতে আমাকে খুব রোমান্টিক কেউ এক গুচ্ছ রজনীগন্ধা গীফট করবে। কিন্তু আমাদের বাসর রাতটা সেইরকম কিছু হওয়ার মতো পরিস্থিতি ছিলো না। আমি যে তাকে খুব আনস্মার্ট, আনরোমান্টিক কেউ মনে করেছিলাম। কিন্তু তিনি আমাকে রজনীগন্ধা কেন দিলেন এই মুহুর্তে!? ইয়াসির কোথায়? এটা দ্বারা কী বুঝাতে চেয়েছেন। এসব ভাবতে ভাবতে আবার মেসেজ,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep10-c13",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\"কিছু বলো\"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c14",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "রিপ্লাই দিলাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep10-c15",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কী করবো? আপনি কোথায়?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c16",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "মেসেজে ক্লো দেওয়া আছে তো!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c17",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "মেসেজে ক্লো! আবার পড়লাম, তাহলে ইনি নীচে বাগানে। রজনীগন্ধা আমার বিয়ের কিছুদিন পর বাগানে লাগানো হয়েছে। যখন ইয়াসির রজনীগন্ধার গাছগুল লাগাচ্ছিলো, বেশ লাগছিলো। আর ইয়াসিরকে এতো সুন্দর লাগছিলো, এক অন্যরকম ভালোলাগা, সবুজের মাঝে এক দীর্ঘদেহী শুভ্র, ব্যক্তিত্বসম্পন্ন পুরুষ! ভেবেছিলাম হয়ত এমনিতেই লাগেচ্ছ, কিন্তু আমার পছন্দকে সামনে রেখে লাগাবে ভাবতেই পারিনি। নীচে নামতেই আবার খুব সুন্দর একটা গীফট বক্স তাতে সাইমুমের একটা বই \"ধ্বংস টাওয়ার\" বইয়ের সাথে একটা চিরকুট,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep10-c18",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "মেসেজ",
          "delivery": "নরম, ধীর ও মায়াবী স্বরে পড়া মেসেজ",
          "text": "\"আমি প্রতীক্ষায় আছি, আমাদের অংশের, আমাদের ভালোবাসার চিহ্নের, যেভাবে প্রতীক্ষা করি সাইমুমের প্রতিটি পর্বের জন্য। \"",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c19",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "উফফ আবার রহস্য, যদিও আমি রহস্য উপন্যাস পড়তে প্রচণ্ড ভালোবাসি। কিন্তু এই মুহুর্তে রহস্য ভালো লাগছে না মোটেও! আমি এতোদিনে সাইমুম সিরিজের এই বইটি পর্যন্ত পড়েছি। যেখানে গল্পের নায়িকা মারিয়া জোসেফাইন প্রেগন্যান্ট। আমি মেসেজ দিলাম।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep10-c20",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কিন্তু আপনি কোথায়?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c21",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "উফফ, তুমি মেসেজ পড় না?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c22",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "আবার ক্লো!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c23",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "এখানে তো আমি কোন ক্লোই পাচ্ছি না। এখানে কী আবার বই কেন?। ভাবতে ভাবতে মাথায় আসলো, ইয়াসির কি স্টাডি রুমে? উফফ এতো রহস্য কেন? তবে দারুণভাবে উপভোগ করছিলাম তার এই লুকোচুরি খেলাটা। আস্তে আস্তে স্টাডি রুমে ঢুকে টেবিলের সামনে যেতেই পিছন দিয়ে জড়িয়ে ধরলো। আমি চোখ বন্ধ করে উপভোগ করছিলাম। এই ভালোলাগা বলে বুঝানো যায় না। শুধু সমস্ত অস্তিত্ব মিশে এক সুখকর অনুভূতির ছোঁয়া দিয়ে যায়! সমস্ত রুম এক অপার্থিব পরিবেশ, ভালোলাগায়, ভালোবাসায় মিশ্রিত। কপট অভিমান করে বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep10-c24",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "এতোদিন লুকোচুরি খেলেছ কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c25",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আমার রাগিণী বউটাকে আরো গভীরভাবে ভালোবাসতে! মেসেজ পাওয়া মূহুর্তে তোমার চেহারাটা দারুণ লাগে।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c26",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "তবে এখন বলেছ কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c27",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "একটা সুসংবাদ আছে। এতো তাড়াতাড়ি বলতাম না। সুসংবাদ দেওয়ার জন্য বলছি!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c28",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কী?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c29",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আমরা অল্প কিছুদিনের মধ্যেই কানাডা শিফট হবো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c30",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কিন্তু কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c31",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "কারণ আলহামদুলিল্লাহ, পি এইচ ডি স্কলারশিপ পেয়েছি। দুইজনই পাড়ি জমাবো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c32",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি একপ্রকার চিৎকার করেই বললাম,",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep10-c33",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কী বলছো? কীসের স্কলারশিপ?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c34",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "তুমি তো হুজুর!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c35",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "জ্বী না, আমি হুজুর না!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c36",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "তাহলে তোমার এই লেবাস কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c37",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "এই লেবাস হুজুরের নয়, মুসলমানের। মুসলমান পুরুষদের বাহ্যিক পরিচয় হলো দাড়ি আর টাকনুর উপর প্যান্ট। আর মহিলাদের বাহ্যিক পরিচয় হলো বোরখা!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c38",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "তবে মসজিদে আজান দাও কেন? কয়েকবার বলেছো ইমামতিও করেছো।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c39",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আপাতত মোটামোটি ফ্রি ছিলাম, তাই এগুলো করছিলাম। ভালোলাগার আরেক জায়গা মসজিদ!",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c40",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "নায়িকা",
          "delivery": "তরুণী নারীকণ্ঠ; একটু অভিমানী, চঞ্চল ও প্রাণবন্ত সংলাপ",
          "text": "কিন্তু এতোদিন বলনি কেন? কয়েকবার আনস্মার্ট হুজুর বলে তিরস্কারও করেছি কিছু বলনি কেন?",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c41",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "সারপ্রাইজ দিতে চেয়েছি।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c42",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "ইয়াসির",
          "delivery": "শান্ত, কোমল ও দুষ্টুমিভরা তরুণ পুরুষ কণ্ঠ",
          "text": "আর কত প্রশ্ন করবে? আমি কী একটু হাগ পেতে পারি না।",
          "isNarration": false
        },
        {
          "id": "ekmutho-ep10-c43",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি পাথরের মতো হয়ে গিয়েছিলাম। তাকে অভিনন্দন জানানোর ভাষাও হারিয়ে ফেলেছিলাম। আপনি থেকে কখন তুমি করে বলেছি বুঝতেই পারিনি! কীভাবে, কী হলো? আমি অধিক খুশিতে স্ট্রোক করবো মনে হচ্ছিলো। হুজুররা শুধু মাদ্রাসার শিক্ষক বা মুয়াজ্জিন হয় না, উচ্চ শিক্ষিতও হয়। উচ্চ শিক্ষিতো হওয়া মানে নিজের ধর্ম, নিজেকে, স্রষ্টাকে ভুলে যাওয়া নয়। স্রষ্টাকে আরও ভালোভাবে জানা, উপলব্ধি করা। আমার ইয়াসির হুজুর নয়, একজন প্র্যাকটিসিং মুসলমান।",
          "isNarration": true
        },
        {
          "id": "ekmutho-ep10-c44",
          "episode": 10,
          "pdfPage": 10,
          "speaker": "বর্ণনা",
          "delivery": "স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত তরুণী নারীকণ্ঠ (সুমাইয়া)",
          "text": "আমি তাকে গভীর আবেগে জড়িয়ে ধরলাম। ঠিক যেখানে তার হৃদয়টা আছে সেখানে জায়গা করে নিলাম। আমি কী পেয়েছি? অবশ্য সে পি এইচ ডি হোল্ডার না হলেও আমার কোন দুঃখ ছিলো না। মনকে এভাবে বুঝাতে শিখে গেছি, আমার স্বামী যেমনই হোক তাতেই আমার মঙ্গল। অঢেল টাকা না থাকলেও আমার দুঃখ নেই, অঢেল সুখ দিতে জানে একজন হুজুর। অঢেল ভালোবাসায় ভরিয়ে দিতে জানে। যদি অঢেল ভালোবাসা নাও থাকে তাতেও আফসোস না করতেও শিখে গেছি, সর্বাবস্থায় আল্লাহর শুকর করতে শিখে গেছি, কারণ দুনিয়ার অপূর্ণতাগুলো আখিরাতে পূরণ হবে জানি।",
          "isNarration": true
        }
      ]
    }
  ]
};
