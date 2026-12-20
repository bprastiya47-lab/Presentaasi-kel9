/**
 * Leo Voice Profile & Natural TTS Preprocessor (Ported from ReFourX — 100% Local Web SpeechSynthesis)
 * Prioritizes Google Bahasa Indonesia / Microsoft Ardi / Neural / Natural voices with natural pitch (1.01).
 */

import { readSafeStorage, writeSafeStorage } from './safeStorage';

export type VoiceCommandLanguage = 'id-ID' | 'en-US';
export type LeoVoiceGender = 'male' | 'female' | 'system';

const LEO_VOICE_GENDER_STORAGE_ID = 'passport_leo_voice_gender_v1';

export interface VoiceCandidateLike {
  name: string;
  lang: string;
  default?: boolean;
  localService?: boolean;
}

const MALE_VOICE_HINTS = [
  'id-id-x-dfz',
  'id-id-x-ide',
  'en-us-x-iom',
  'en-us-x-iol',
  'en-us-x-tpd',
  'microsoft ardi',
  'ardi',
  'andika',
  'budi',
  'dimas',
  'pria',
  'guy',
  'david',
  'daniel',
  'andrew',
  'ryan',
  'male',
];

const FEMALE_VOICE_HINTS = [
  'id-id-x-idc',
  'id-id-x-idd',
  'microsoft gadis',
  'gadis',
  'damayanti',
  'wanita',
  'aria',
  'jenny',
  'samantha',
  'female',
];

const HIGH_QUALITY_NEURAL_HINTS = [
  'google bahasa indonesia',
  'natural',
  'neural',
  'wavenet',
  'online',
  'microsoft ardi',
  'microsoft gadis',
  'id-id-x-dfz',
  'id-id-x-ide',
];

function matchesHint(lowerName: string, hints: readonly string[]): boolean {
  for (const hint of hints) {
    if (hint === 'male' || hint === 'female') {
      const re = new RegExp(`\\b${hint}\\b`, 'i');
      if (re.test(lowerName)) return true;
    } else if (lowerName.includes(hint)) {
      return true;
    }
  }
  return false;
}

export function loadLeoVoiceGender(): LeoVoiceGender {
  const raw = readSafeStorage(LEO_VOICE_GENDER_STORAGE_ID);
  if (raw === 'female' || raw === 'system' || raw === 'male') return raw;
  return 'male';
}

export function saveLeoVoiceGender(gender: LeoVoiceGender): LeoVoiceGender {
  writeSafeStorage(LEO_VOICE_GENDER_STORAGE_ID, gender);
  return gender;
}

export function selectPreferredLeoVoice<T extends VoiceCandidateLike>(
  voices: readonly T[],
  lang: VoiceCommandLanguage = 'id-ID',
  gender: LeoVoiceGender = loadLeoVoiceGender()
): { voice: T | null; matchedGender: boolean } {
  if (!voices || voices.length === 0) {
    return { voice: null, matchedGender: false };
  }

  const targetLang = lang.toLowerCase();
  const prefix = targetLang.slice(0, 2);
  const pool = voices.filter((v) => {
    const vLang = String(v.lang || '').toLowerCase();
    return vLang === targetLang || vLang.startsWith(`${prefix}-`) || vLang === prefix;
  });

  if (pool.length === 0) {
    return { voice: null, matchedGender: false };
  }

  if (gender === 'system') {
    const exact = pool.find((v) => v.lang.toLowerCase() === targetLang) || pool[0];
    return { voice: exact, matchedGender: true };
  }

  const wantMale = gender === 'male';
  let best: T = pool[0];
  let bestScore = -Infinity;
  let bestMatchedTarget = false;

  for (const v of pool) {
    const lowerName = String(v.name || '').toLowerCase();
    const vLang = String(v.lang || '').toLowerCase();
    const isFemale = matchesHint(lowerName, FEMALE_VOICE_HINTS);
    const isMale = !isFemale && matchesHint(lowerName, MALE_VOICE_HINTS);
    const isHighQualityNeural = matchesHint(lowerName, HIGH_QUALITY_NEURAL_HINTS);

    let score = 0;
    if (vLang === targetLang) score += 12;
    if (isHighQualityNeural) score += 45;
    if (lowerName.includes('google bahasa indonesia')) score += 20;
    if (v.localService) score += 3;

    let matchedTarget = false;
    if (wantMale) {
      if (isMale) {
        score += 50;
        matchedTarget = true;
      } else if (isFemale) {
        score -= 18;
      }
    } else {
      if (isFemale) {
        score += 50;
        matchedTarget = true;
      } else if (isMale) {
        score -= 18;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      best = v;
      bestMatchedTarget = matchedTarget;
    }
  }

  return { voice: best, matchedGender: bestMatchedTarget };
}

/**
 * Natural calibrated pitch: 1.01 default (strictly >= 0.94 to avoid robotic distortion).
 */
export function resolveLeoVoicePitch(
  gender: LeoVoiceGender,
  matchedGender: boolean,
  basePitch = 1.01
): number {
  if (gender === 'system') return 1.0;
  const safeBase = Number.isFinite(basePitch) ? basePitch : 1.01;
  if (gender === 'male') {
    const target = matchedGender ? safeBase : 0.96;
    return Number(Math.max(0.94, Math.min(1.06, target)).toFixed(2));
  }
  const target = matchedGender ? 1.03 : 1.05;
  return Number(Math.max(0.98, Math.min(1.08, target)).toFixed(2));
}

export function prepareNaturalTtsText(
  rawText: string,
  lang: VoiceCommandLanguage = 'id-ID'
): string {
  const input = (rawText || '').trim();
  if (!input) return '';
  const isEn = lang === 'en-US';

  return input
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0E}\u{FE0F}\u{200D}]/gu, ' ')
    .replace(/[*_`~#]+/g, '')
    .replace(/\s*[·•|—–]\s*/g, ', ')
    .replace(/\s*&\s*/g, isEn ? ' and ' : ' dan ')
    .replace(/\s*,\s*,+/g, ', ')
    .replace(/\s+([,.;!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
