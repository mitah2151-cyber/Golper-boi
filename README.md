# ম্যাডাম অডিও স্টুডিও (Madam Audio Studio — Android Capacitor App)

কোনো Cloud Server, VPS, PC Server, Firebase বা Supabase ছাড়াই প্রতিটি Android ফোনে স্বতন্ত্রভাবে চালানোর জন্য **Capacitor + React + TypeScript + Local SQLite + App Private Storage** আর্কিটেকচারে তৈরি অডিওবুক ও অডিও ড্রামা অ্যাপ।

---

## প্রধান বৈশিষ্ট্যসমূহ

1. **১১ পর্বের সম্পূর্ণ “ম্যাডাম” অডিও ড্রামা**:
   - মূল স্ক্রিপ্ট ও ৯টি চরিত্রের আলাদা Gemini কণ্ঠ (`Puck`, `Kore`, `Zephyr`, `Charon`, `Fenrir`) অক্ষত রাখা হয়েছে।
2. **সম্পূর্ণ অফলাইন লোকাল স্টোরেজ (সার্ভারহীন)**:
   - `@capacitor-community/sqlite` (`madam_audiobook_db`): গল্প, পর্ব, স্ক্রিপ্ট ও অডিও ইনডেক্স সংরক্ষণ।
   - `@capacitor/filesystem` (`Directory.Data`): তৈরি হওয়া `.wav` অডিও ফাইল ফোনের প্রাইভেট স্টোরেজে সংরক্ষণ ও সরাসরি স্ট্রিমিং URI দিয়ে প্লে (কম RAM-এ মসৃণ চলে)।
   - একবার তৈরি হওয়া অডিও অফলাইনেই বারবার শোনা যায়—পুনরায় API খরচ হয় না।
3. **জিরো-কী ফ্রি ডিভাইস ভয়েস ও বিল্ড-টাইম ডিফল্ট Key হুক**:
   - কোনো Gemini API Key না দিলেও অ্যাপের ভেতরে **ফ্রি ডিভাইস ভয়েস** (`DeviceTtsPlugin.java` / Android `TextToSpeech` বাংলা ভয়েস ও Web Speech fallback) দিয়ে সব পর্ব তাৎক্ষণিক শোনা যায়; Gemini ফ্রি-টিয়ার কোটা শেষ হলে বা অফলাইনেও অটোমেটিক ফ্রি ডিভাইস ভয়েসে প্লে হয়।
   - চাইলে পিসিতে বিল্ড করার সময় gitignored `.env.local` (`VITE_DEFAULT_GEMINI_API_KEY`) অথবা `android/keystore.properties` (`DEFAULT_GEMINI_API_KEY`) ফাইলে একটি বিল্ড-টাইম ডিফল্ট ফ্রি-টিয়ার Gemini Key যোগ করতে পারেন (সোর্স কোডে কোনো Key হার্ডকোড করা নেই)।
   - ব্যবহারকারী চাইলে **সেটিংস** থেকে নিজের ব্যক্তিগত Gemini API Key যোগ করলে সেটি সর্বদা অগ্রাধিকার পায় এবং `SecureKeyPlugin.java`-র মাধ্যমে **Android Keystore (`AES/GCM/NoPadding`)** দিয়ে এনক্রিপ্ট হয়ে সংরক্ষিত থাকে।
   - **সতর্কতা**: যেকোনো client-side Android APK-র মধ্যে থাকা কী চুরি-অযোগ্য নয়; তাই প্রতিটি ফোনে আলাদা কী ব্যবহার করুন এবং Google AI Studio-তে কোটা/খরচ সীমা নির্ধারণ করুন। API Key কখনো ব্যাকআপ, লগ বা ত্রুটি বার্তায় যুক্ত হয় না।
4. **লক-স্ক্রিন ও নোটিফিকেশন কন্ট্রোল**:
   - `MediaPlaybackService.java` এবং Web `MediaSession` দিয়ে স্ক্রিন বন্ধ থাকা অবস্থায় ও নোটিফিকেশন প্যানেলে Play / Pause / Next / Previous বাটন কাজ করে।
5. **নিজস্ব গল্প ব্যবস্থাপনা, অফলাইন `.wav` ডাউনলোড ও অডিও ব্যাকআপ**:
   - নতুন গল্প যোগ (`.txt` আপলোড বা পেস্ট), পুরোনো গল্পে পর্ব যোগ, গল্প সম্পাদনা ও মুছে ফেলা।
   - **ব্যাকআপ ও অডিও ডাউনলোড**: ব্যাকআপে কোনো HTML ফাইল থাকে না—প্রতিটি গল্পের সব পর্ব একবারে `.wav` হিসেবে অফলাইন ডাউনলোড, প্রতিটি পর্ব আলাদাভাবে `.wav` ফাইল হিসেবে সেভ/শেয়ার এবং গল্প + `.wav` অডিওসহ `.zip` ব্যাকআপ এক্সপোর্ট ও নন-ডেস্ট্রাক্টিভ ইমপোর্ট করা যায়।
   - প্রয়োজনে গল্পসমূহ ট্যাব থেকে গল্পের স্ট্যান্ডঅ্যালোন `.html` কপি/ডাউনলোডের সুবিধাও আলাদা রয়েছে।

---

## Android APK তৈরির নির্দেশনা (Android Studio ও Gradle)

> **প্রয়োজনীয় সফটওয়্যার**: Node.js (>=20/22), Java JDK 17 বা 21, এবং Android Studio (Android SDK)।

### ধাপ ০ (ঐচ্ছিক): ডিফল্ট ফ্রি Gemini Key বিল্ডে যুক্ত করা
অ্যাপটি কোনো Key ছাড়াই ফ্রি ডিভাইস ভয়েসে চলে। তবে চাইলে বিল্ড-টাইম ডিফল্ট Key দিতে পারেন:
- ওয়েব/Capacitor বান্ডেলের জন্য প্রজেক্ট রুটে `.env.local` তৈরি করে `VITE_DEFAULT_GEMINI_API_KEY=...` যোগ করুন (`.env.example` দেখুন)।
- Android `BuildConfig`-এর জন্য `android/keystore.properties` ফাইলে `DEFAULT_GEMINI_API_KEY=...` যোগ করুন (`android/keystore.properties.example` দেখুন)।
*(এই ফাইলগুলো `.gitignore`-এ রয়েছে—কখনো Git-এ কমিট করবেন না।)*

### ধাপ ১: ওয়েব বান্ডেল ও Capacitor সিঙ্ক
প্রজেক্টের রুট ফোল্ডারে টার্মিনালে নিচের কমান্ডগুলো চালান:
```bash
npm install
npm run cap:sync
```
(`cap:sync` প্রথমে `vite build` চালিয়ে `dist/` তৈরি করবে এবং তারপর `npx cap sync android` দিয়ে `android/` প্রজেক্টে আপডেট পাঠাবে।)

### ধাপ ২: Android Studio দিয়ে ওপেন করে Debug APK তৈরি
1. Android Studio চালু করে **Open** এ ক্লিক করুন এবং এই প্রজেক্টের `android/` ফোল্ডারটি নির্বাচন করুন।
2. Gradle Sync শেষ হতে দিন।
3. মেনু থেকে **Build → Build Bundle(s) / APK(s) → Build APK(s)** ক্লিক করুন।
   অথবা টার্মিনালে `android/` ফোল্ডারের ভেতর চালান:
   ```bash
   cd android
   ./gradlew assembleDebug
   ```
4. তৈরি হওয়া Debug APK পাবেন এখানে:
   `android/app/build/outputs/apk/debug/app-debug.apk`

### ধাপ ৩: Release APK (Signed) তৈরি
1. একটি সাইনিং Keystore তৈরি করুন (`android/` ফোল্ডারে):
   ```bash
   keytool -genkey -v -keystore android/madam-release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias madam-key
   ```
2. `android/keystore.properties.example` কপি করে `android/keystore.properties` বানান এবং আপনার পাসওয়ার্ড ও `keyAlias` বসান (কখনো এটি Git-এ কমিট করবেন না)।
3. Release APK বিল্ড করুন:
   ```bash
   cd android
   ./gradlew assembleRelease
   ```
   ফাইল পাওয়া যাবে: `android/app/build/outputs/apk/release/app-release.apk`

---

## এই এনভায়রনমেন্টে যা যা যাচাই করা হয়েছে ও যা করা যায়নি
- **যাচাই হয়েছে**: TypeScript টাইপচেক (`tsc --noEmit`), Vite প্রোডাকশন বিল্ড (`vite build`), ওয়েব প্রিভিউ সার্ভার, এবং Capacitor `android/` প্রজেক্ট ও নেটিভ প্লাগইন সিঙ্ক (`npx cap sync android`)।
- **এখানে চালানো সম্ভব হয়নি**: এই Linux কন্টেইনারে Java JDK, Android SDK, Gradle বা Android Emulator নেই; তাই Gradle দিয়ে `.apk` ফাইল কম্পাইল করা এবং আসল Android ফোনে SQLite, Android Keystore, `DeviceTtsPlugin` ও Lock-Screen নোটিফিকেশন রানটাইম পরীক্ষা আপনার পিসি/Android Studio-তে সম্পন্ন করতে হবে।
