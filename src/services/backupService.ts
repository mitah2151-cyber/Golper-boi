import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import JSZip from 'jszip';
import type { AudioLanguageCode } from '../data/languages';
import type { AudioStory } from '../data/madamTypes';
import { resolveVoiceForSpeaker } from '../data/storiesRegistry';
import {
  buildSceneCacheKey,
  buildTrackSceneBlocks,
} from '../hooks/useAudioDramaPlayer';
import {
  isGeminiOrCartesiaModel,
  readSceneAudioBase64ForBackup,
  resolveOfflineAudioForBlock,
  restoreSceneAudioFromBackup,
  saveSceneAudioToStorage,
  uint8ArrayToBase64,
} from './audioStorage';
import { synthesizeSceneViaGeminiDirect } from './geminiTtsClient';
import {
  type AudioCacheRecord,
  getAllStories,
  listAudioCacheRecords,
  saveStoryToDb,
} from './localDatabase';
import { scheduleIncrementalAutoBackup } from './autoBackupService';
import {
  exportAllPlaybackHistoryState,
  importPlaybackHistoryState,
  type PlaybackHistoryMap,
} from '../utils/playbackHistory';
import {
  type AllVoiceLocks,
  exportAllVoiceLocks,
  importVoiceLocks,
} from './voiceLockService';

export interface BackupManifest {
  format: 'madam-audiobook-backup-v1';
  createdAt: string;
  apiKeyExcluded: true;
  includesAudio: boolean;
  storiesCount: number;
  audioCount: number;
}

export interface BackupInspection {
  manifest: BackupManifest;
  stories: AudioStory[];
  audioRecords: AudioCacheRecord[];
  newStories: AudioStory[];
  duplicateStories: AudioStory[];
  voiceLocks?: AllVoiceLocks;
  playbackHistory?: { history?: PlaybackHistoryMap; lastStoryId?: string | null };
  zipInstance: JSZip;
}

const SPEAKER_TAG_MAP: Record<string, string> = {
  ইমু: 'Emu',
  ম্যাডাম: 'Madam',
  তপু: 'Topu',
  তুহিন: 'Tuhin',
  আবীর: 'Abir',
  'আজহার ভাই': 'Azhar',
  আইনা: 'Aina',
  হোটেলবয়: 'HotelBoy',
  'বরগুনার ছেলে': 'BargunaBoy',
  নায়ক: 'Hero',
  'পেত্নীর বাবা': 'PetniFather',
  'পেত্নীর মা': 'PetniMother',
  পেত্নী: 'Petni',
  'ভূত প্রহরী': 'GhostGuard',
  'ভূত ১': 'Ghost1',
  'ভূত ২': 'Ghost2',
  'গফুর মিয়া': 'GafurMia',
  বন্ধু: 'Friend',
  বর্ণনা: 'Narrator',
  বর্ণনাকারী: 'Narrator',
  কথক: 'Narrator',
  'কথক (নারী)': 'Narrator',
  'কথক (পুরুষ)': 'Narrator',
  নায়িকা: 'Heroine',
  নায়িকা: 'Heroine',
  ইয়াসির: 'Yasir',
  ইয়াসির: 'Yasir',
  শাশুড়ি: 'MotherInLaw',
  শাশুড়ি: 'MotherInLaw',
  মা: 'Mother',
  বাবা: 'Father',
  স্বামী: 'Husband',
  স্ত্রী: 'Wife',
  ভাই: 'Brother',
  বোন: 'Sister',
  ডাক্তার: 'Doctor',
  পুলিশ: 'Police',
  মেয়ে: 'Girl',
  মেয়ে: 'Girl',
  ছেলে: 'Boy',
  সুমু: 'Sumu',
  রানা: 'Rana',
  'কালু কাকা': 'KaluKaka',
  'গ্রামের মানুষ': 'Villager',
  বিষ্ণু: 'Bishnu',
  নকুল: 'Nokul',
  সোলায়মান: 'Solaiman',
  সোলায়মান: 'Solaiman',
  লোকটা: 'Traveler',
  'হাবিব মিয়া': 'HabibMia',
  'হাবিব মিয়া': 'HabibMia',
  জামাই: 'Jamai',
  শ্বশুর: 'FatherInLaw',
  বস: 'Boss',
  'মেয়ে ১': 'Girl1',
  'মেয়ে ১': 'Girl1',
  'মেয়ে ২': 'Girl2',
  'মেয়ে ২': 'Girl2',
  'মেয়ে ৩': 'Girl3',
  'মেয়ে ৩': 'Girl3',
  হেলপার: 'Helper',
  গার্লফ্রেন্ড: 'Girlfriend',
  সাহেব: 'Saheb',
  'এয়ার হোস্টেস': 'AirHostess',
  'এয়ার হোস্টেস': 'AirHostess',
  লোক: 'Man',
  আব্বু: 'Abbu',
  আব্বা: 'Abba',
  অতিথি: 'Guest',
  চাচা: 'Uncle',
  ভদ্রলোক: 'Gentleman',
  সাংবাদিক: 'Journalist',
  'পিচ্চি মেয়ে': 'LittleGirl',
  'পিচ্চি মেয়ে': 'LittleGirl',
  'মেয়ের বাবা': 'GirlsFather',
  'মেয়ের বাবা': 'GirlsFather',
  প্রেমিকা: 'Lover',
  নাবিলা: 'Nabila',
  'নাবিলার মা': 'NabilasMom',
  নাসির: 'Nasir',
  বুয়া: 'Maid',
  বুয়া: 'Maid',
  কুলসুম: 'Kulsum',
};

function toSafeTag(speaker: string): string {
  const normalized = speaker.trim();
  if (SPEAKER_TAG_MAP[normalized]) return SPEAKER_TAG_MAP[normalized];
  const ascii = normalized.replace(/[^a-zA-Z0-9]/g, '');
  if (ascii.length >= 2) return ascii.slice(0, 20);
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return `Speaker${(hash % 89) + 10}`;
}

export async function downloadStoryAudioOfflineBatch(params: {
  story: AudioStory;
  expressive: boolean;
  audioLanguage?: AudioLanguageCode;
  forceRegenerate?: boolean;
  shouldCancel: () => boolean;
  onProgress: (percent: number, label: string) => void;
}): Promise<{ downloaded: number; skippedCached: number; totalScenes: number }> {
  const {
    story,
    expressive,
    audioLanguage = 'auto',
    forceRegenerate = false,
    shouldCancel,
    onProgress,
  } = params;
  const mode = expressive ? 'exp' : 'lite';

  const queue: Array<{
    blockId: string;
    trackId: string;
    trackTitle: string;
    blockIndex: number;
    sceneKey: string;
    parts: Array<{
      speakerTag: string;
      voiceName: string;
      gender: 'male' | 'female';
      style: string;
      text: string;
    }>;
  }> = [];

  for (const track of story.tracks) {
    const blocks = buildTrackSceneBlocks(
      track,
      story.defaultVoice,
      story.characterDirections,
      undefined,
      undefined,
      story.id
    );
    for (const block of blocks) {
      const sceneKey = buildSceneCacheKey(block.id, expressive, audioLanguage);
      const parts: Array<{
        speakerTag: string;
        voiceName: string;
        gender: 'male' | 'female';
        style: string;
        text: string;
      }> = [];

      for (const cue of block.cues) {
        const profile = resolveVoiceForSpeaker(
          cue.speaker,
          story.defaultVoice,
          undefined,
          story.characterDirections,
          story.id
        );
        const speakerTag = toSafeTag(cue.speaker);
        const style = `${profile.styleDirective}. Delivery: ${cue.delivery}`;
        const prev = parts[parts.length - 1];
        if (
          prev &&
          prev.speakerTag === speakerTag &&
          prev.voiceName === profile.prebuiltVoice
        ) {
          prev.text = `${prev.text} ${cue.text}`;
        } else {
          parts.push({
            speakerTag,
            voiceName: profile.prebuiltVoice,
            gender: profile.gender,
            style,
            text: cue.text,
          });
        }
      }

      queue.push({
        blockId: block.id,
        trackId: track.id,
        trackTitle: track.title,
        blockIndex: block.blockIndex,
        sceneKey,
        parts,
      });
    }
  }

  let downloaded = 0;
  let skippedCached = 0;
  const totalScenes = queue.length;
  for (let i = 0; i < queue.length; i++) {
    if (shouldCancel()) {
      break;
    }
    const item = queue[i];
    const pct = Math.max(1, Math.round(((i + 1) / totalScenes) * 100));

    if (!forceRegenerate) {
      const altKey = buildSceneCacheKey(item.blockId, !expressive, audioLanguage);
      const cached = await resolveOfflineAudioForBlock({
        primaryKey: item.sceneKey,
        alternateKey: altKey,
        storyId: story.id,
        trackId: item.trackId,
        blockIndex: item.blockIndex,
        preferredLang: audioLanguage,
      });
      if (cached) {
        if (cached.isObjectUrl) URL.revokeObjectURL(cached.url);
        skippedCached++;
        onProgress(
          pct,
          `আগে থেকেই ডাউনলোড করা (${i + 1}/${totalScenes}): ${item.trackTitle}`
        );
        continue;
      }
    }

    onProgress(
      pct,
      `অডিও তৈরি ও ডাউনলোড হচ্ছে (${i + 1}/${totalScenes}): ${item.trackTitle}...`
    );

    const { base64Wav, mimeType, modelUsed, providerUsed } =
      await synthesizeSceneViaGeminiDirect({
        parts: item.parts,
        useLiteForSingle: !expressive,
        audioLanguage,
        sceneCachePrefix: item.blockId,
        preferredTtsProvider: 'auto',
        forceRegenerate,
      });
    // Strict provider isolation: never persist audio from non-Gemini/Cartesia providers
    if (
      !isGeminiOrCartesiaModel(modelUsed) &&
      !isGeminiOrCartesiaModel(providerUsed)
    ) {
      continue;
    }
    let duplicateSkipped = false;
    await saveSceneAudioToStorage({
      sceneKey: item.sceneKey,
      storyId: story.id,
      trackId: item.trackId,
      blockIndex: item.blockIndex,
      mode,
      modelUsed,
      base64Wav,
      mimeType,
      overwrite: forceRegenerate,
      onDuplicateSkipped: () => {
        duplicateSkipped = true;
      },
    });
    if (duplicateSkipped) {
      skippedCached++;
    } else {
      downloaded++;
      scheduleIncrementalAutoBackup('audio_saved');
    }
  }

  return { downloaded, skippedCached, totalScenes };
}

function triggerWebBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function exportBackupZip(options: {
  includeAudio: boolean;
  storyId?: string;
  onProgress?: (percent: number, label: string) => void;
}): Promise<{ filename: string; sharedOrSaved: string; audioCount: number }> {
  const { includeAudio, storyId, onProgress } = options;
  onProgress?.(5, 'গল্প ও অডিও সূচি সংগ্রহ করা হচ্ছে...');

  const allStories = await getAllStories();
  const stories = storyId ? allStories.filter((s) => s.id === storyId) : allStories;
  if (storyId && stories.length === 0) {
    throw new Error('নির্বাচিত গল্পটি পাওয়া যায়নি।');
  }

  const allAudioRecords = includeAudio ? await listAudioCacheRecords() : [];
  const audioRecords = storyId
    ? allAudioRecords.filter((rec) => rec.storyId === storyId)
    : allAudioRecords;

  const zip = new JSZip();
  const manifest: BackupManifest = {
    format: 'madam-audiobook-backup-v1',
    createdAt: new Date().toISOString(),
    apiKeyExcluded: true,
    includesAudio: includeAudio,
    storiesCount: stories.length,
    audioCount: audioRecords.length,
  };

  const allVoiceLocks = exportAllVoiceLocks();
  const scopedVoiceLocks = storyId
    ? allVoiceLocks[storyId]
      ? { [storyId]: allVoiceLocks[storyId] }
      : {}
    : allVoiceLocks;

  const allPlayback = exportAllPlaybackHistoryState();
  const scopedPlayback = storyId
    ? {
        history: allPlayback.history[storyId]
          ? { [storyId]: allPlayback.history[storyId] }
          : {},
        lastStoryId: allPlayback.lastStoryId === storyId ? storyId : null,
      }
    : allPlayback;

  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  zip.file('stories.json', JSON.stringify(stories, null, 2));
  zip.file('voice_locks.json', JSON.stringify(scopedVoiceLocks, null, 2));
  zip.file('playback_history.json', JSON.stringify(scopedPlayback, null, 2));

  if (includeAudio && audioRecords.length > 0) {
    zip.file('audio_index.json', JSON.stringify(audioRecords, null, 2));
    for (let i = 0; i < audioRecords.length; i++) {
      const rec = audioRecords[i];
      const pct = 15 + Math.round(((i + 1) / audioRecords.length) * 60);
      onProgress?.(
        pct,
        `অডিও ফাইল (.wav/.mp3) ব্যাকআপে যুক্ত হচ্ছে (${i + 1}/${audioRecords.length})...`
      );
      const base64 = await readSceneAudioBase64ForBackup(rec.filePath);
      if (base64) {
        zip.file(rec.filePath, base64, { base64: true });
      }
    }
  }

  onProgress?.(82, 'অডিও ব্যাকআপ ZIP তৈরি হচ্ছে...');
  const timestamp = new Date()
    .toISOString()
    .replace(/[:T]/g, '-')
    .slice(0, 16);
  const singleStorySlug =
    storyId && stories[0]
      ? stories[0].title
          .replace(/[^\p{L}\p{N}_-]+/gu, '_')
          .replace(/^_+|_+$/g, '')
          .slice(0, 36) || 'story'
      : '';
  const filename = singleStorySlug
    ? `golper-boi-${singleStorySlug}-${timestamp}.zip`
    : `madam-audio-backup-${timestamp}.zip`;

  if (Capacitor.isNativePlatform()) {
    const uint8 = await zip.generateAsync(
      { type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 6 } },
      (meta) => {
        onProgress?.(
          82 + Math.round(meta.percent * 0.16),
          'ZIP কম্প্রেস করা হচ্ছে...'
        );
      }
    );
    const base64Zip = uint8ArrayToBase64(uint8);
    const saved = await Filesystem.writeFile({
      path: filename,
      data: base64Zip,
      directory: Directory.Cache,
      recursive: true,
    });
    onProgress?.(100, 'শেয়ার মেনু খোলা হচ্ছে...');
    try {
      await Share.share({
        title: 'Golper Boi অডিও ব্যাকআপ',
        text: `গল্প ও ${audioRecords.length}টি অডিও ফাইল ব্যাকআপ ZIP (API Key বাদে)`,
        url: saved.uri,
        dialogTitle: 'অডিও ব্যাকআপ ZIP সংরক্ষণ বা শেয়ার করুন',
      });
      return {
        filename,
        sharedOrSaved: 'অ্যান্ড্রয়েড শেয়ার মেনুতে পাঠানো হয়েছে',
        audioCount: audioRecords.length,
      };
    } catch {
      await Filesystem.writeFile({
        path: `MadamAudioStudio/${filename}`,
        data: base64Zip,
        directory: Directory.Documents,
        recursive: true,
      }).catch(() => undefined);
      return {
        filename,
        sharedOrSaved: `Documents/MadamAudioStudio/${filename} হিসেবে সংরক্ষিত`,
        audioCount: audioRecords.length,
      };
    }
  }

  const blob = await zip.generateAsync(
    { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } },
    (meta) => {
      onProgress?.(
        82 + Math.round(meta.percent * 0.18),
        'ZIP ডাউনলোডের জন্য প্রস্তুত হচ্ছে...'
      );
    }
  );
  triggerWebBlobDownload(blob, filename);
  onProgress?.(100, 'সম্পন্ন');
  return {
    filename,
    sharedOrSaved: 'ডাউনলোড শুরু হয়েছে',
    audioCount: audioRecords.length,
  };
}

export async function inspectBackupZipFile(
  file: File,
  onProgress?: (percent: number, label: string) => void
): Promise<BackupInspection> {
  onProgress?.(15, 'ZIP ফাইল পড়া হচ্ছে...');
  const arrayBuffer = await file.arrayBuffer();
  const zipInstance = await JSZip.loadAsync(arrayBuffer);

  const manifestFile = zipInstance.file('manifest.json');
  const storiesFile = zipInstance.file('stories.json');
  if (!manifestFile || !storiesFile) {
    throw new Error('এটি সঠিক ব্যাকআপ ZIP ফাইল নয় (manifest.json বা stories.json নেই)।');
  }

  const manifest = JSON.parse(
    await manifestFile.async('string')
  ) as BackupManifest;
  if (manifest.format !== 'madam-audiobook-backup-v1') {
    throw new Error('ব্যাকআপ ফরম্যাটটি সমর্থিত নয়।');
  }

  const stories = JSON.parse(await storiesFile.async('string')) as AudioStory[];
  if (!Array.isArray(stories)) {
    throw new Error('ব্যাকআপের গল্প ডেটা অকার্যকর।');
  }

  const audioIndexFile = zipInstance.file('audio_index.json');
  const audioRecords: AudioCacheRecord[] = audioIndexFile
    ? (JSON.parse(await audioIndexFile.async('string')) as AudioCacheRecord[])
    : [];

  const existing = await getAllStories();
  const existingIds = new Set(existing.map((s) => s.id));
  const existingSignatures = new Set(
    existing.map((s) => `${s.title.trim().toLowerCase()}::${s.author.trim().toLowerCase()}`)
  );

  const newStories: AudioStory[] = [];
  const duplicateStories: AudioStory[] = [];

  for (const st of stories) {
    const sig = `${st.title.trim().toLowerCase()}::${st.author.trim().toLowerCase()}`;
    if (existingIds.has(st.id) || existingSignatures.has(sig)) {
      duplicateStories.push(st);
    } else {
      newStories.push(st);
    }
  }

  const voiceLocksFile = zipInstance.file('voice_locks.json');
  const voiceLocks = voiceLocksFile
    ? (JSON.parse(await voiceLocksFile.async('string')) as AllVoiceLocks)
    : undefined;
  const playbackFile = zipInstance.file('playback_history.json');
  const playbackHistory = playbackFile
    ? (JSON.parse(await playbackFile.async('string')) as {
        history?: PlaybackHistoryMap;
        lastStoryId?: string | null;
      })
    : undefined;

  onProgress?.(40, 'ব্যাকআপ বিশ্লেষণ সম্পন্ন');
  return {
    manifest,
    stories,
    audioRecords,
    newStories,
    duplicateStories,
    voiceLocks,
    playbackHistory,
    zipInstance,
  };
}

export async function applyBackupImport(params: {
  inspection: BackupInspection;
  duplicateStrategy: 'skip' | 'keep_copy';
  onProgress?: (percent: number, label: string) => void;
}): Promise<{ importedStories: number; importedAudio: number }> {
  const { inspection, duplicateStrategy, onProgress } = params;
  const idRemap = new Map<string, string>();
  const storiesToSave: AudioStory[] = [];

  for (const st of inspection.newStories) {
    storiesToSave.push(st);
    idRemap.set(st.id, st.id);
  }

  if (duplicateStrategy === 'keep_copy') {
    for (const dup of inspection.duplicateStories) {
      const copyId = dup.isBuiltIn
        ? `copy-${dup.id}-${Date.now().toString(36)}`
        : `copy-${Date.now().toString(36)}-${Math.random()
            .toString(36)
            .slice(2, 6)}`;
      idRemap.set(dup.id, copyId);
      storiesToSave.push({
        ...dup,
        id: copyId,
        isBuiltIn: false,
        title: `${dup.title} (কপি)`,
        tracks: dup.tracks.map((tr) => ({
          ...tr,
          id: `${copyId}-tr-${tr.number}`,
        })),
      });
    }
  }

  onProgress?.(55, 'লোকাল ডেটাবেসে গল্প সংরক্ষণ হচ্ছে...');
  for (const st of storiesToSave) {
    await saveStoryToDb(st);
  }

  let importedAudio = 0;
  const totalAudio = inspection.audioRecords.length;
  for (let i = 0; i < totalAudio; i++) {
    const rec = inspection.audioRecords[i];
    const mappedStoryId = idRemap.get(rec.storyId);
    const targetStoryId =
      mappedStoryId ??
      (inspection.duplicateStories.some((d) => d.id === rec.storyId)
        ? rec.storyId
        : undefined);
    if (!targetStoryId) continue;

    const zipEntry = inspection.zipInstance.file(rec.filePath);
    if (!zipEntry) continue;
    const base64 = await zipEntry.async('base64');
    const restored = await restoreSceneAudioFromBackup(
      { ...rec, storyId: targetStoryId },
      base64
    );
    if (restored) {
      importedAudio++;
    }
    const pct = 60 + Math.round(((i + 1) / totalAudio) * 38);
    onProgress?.(pct, `অডিও (.wav/.mp3) পুনঃস্থাপন হচ্ছে (${i + 1}/${totalAudio})...`);
  }

  if (inspection.voiceLocks) {
    importVoiceLocks(inspection.voiceLocks, true);
  }
  if (inspection.playbackHistory) {
    importPlaybackHistoryState(inspection.playbackHistory);
  }

  onProgress?.(100, 'ইমপোর্ট সম্পন্ন হয়েছে');
  return { importedStories: storiesToSave.length, importedAudio };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildLocalStoryHtml(story: AudioStory): string {
  const episodesHtml = story.tracks
    .map((track) => {
      const linesHtml = track.cues
        .map(
          (cue) => `
          <div class="cue">
            <div class="meta">${escapeHtml(cue.speaker)} · ${escapeHtml(cue.delivery)}</div>
            <p>${escapeHtml(cue.text)}</p>
          </div>`
        )
        .join('\n');

      return `
      <section class="episode">
        <h2>${escapeHtml(track.title)}</h2>
        <p class="sub">${escapeHtml(track.subtitle)}</p>
        ${linesHtml}
      </section>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(story.title)} — সম্পূর্ণ স্ক্রিপ্ট</title>
  <style>
    body { margin: 0; padding: 24px; background: #11100F; color: #F4F1EA; font-family: system-ui, -apple-system, sans-serif; line-height: 1.8; }
    .container { max-width: 760px; margin: 0 auto; }
    header { border-bottom: 1px solid #2A2623; padding-bottom: 16px; margin-bottom: 24px; }
    h1 { margin: 0; font-size: 28px; color: #F4F1EA; }
    .author { color: #A8A29E; font-size: 14px; margin-top: 6px; }
    .episode { border-bottom: 1px solid #262320; padding-bottom: 24px; margin-bottom: 28px; }
    h2 { color: #D95D39; font-size: 20px; margin-bottom: 4px; }
    .sub { color: #78716C; font-size: 13px; margin-top: 0; }
    .cue { padding: 10px 0; border-top: 1px solid #1E1B18; }
    .meta { font-size: 12px; color: #A8A29E; font-weight: 600; }
    p { margin: 6px 0 0; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>${escapeHtml(story.title)}</h1>
      <div class="author">রচনা: ${escapeHtml(story.author)} · ${story.tracks.length} পর্ব</div>
    </header>
    ${episodesHtml}
  </div>
</body>
</html>`;
}

export async function exportLocalHtmlFile(story: AudioStory): Promise<string> {
  const html = buildLocalStoryHtml(story);
  const safeName =
    story.title.replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 40) || 'story';
  const filename = `${safeName}-script.html`;

  if (Capacitor.isNativePlatform()) {
    const saved = await Filesystem.writeFile({
      path: filename,
      data: html,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    try {
      await Share.share({
        title: `${story.title} — HTML`,
        url: saved.uri,
        dialogTitle: 'HTML ফাইল সংরক্ষণ বা শেয়ার করুন',
      });
      return 'শেয়ার মেনুতে পাঠানো হয়েছে';
    } catch {
      await Filesystem.writeFile({
        path: `MadamAudioStudio/${filename}`,
        data: html,
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
        recursive: true,
      }).catch(() => undefined);
      return `Documents/MadamAudioStudio/${filename} হিসেবে সংরক্ষিত`;
    }
  }

  triggerWebBlobDownload(
    new Blob([html], { type: 'text/html;charset=utf-8' }),
    filename
  );
  return 'HTML ফাইল ডাউনলোড শুরু হয়েছে';
}
