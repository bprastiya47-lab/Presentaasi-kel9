import type { VoiceCommandLanguage } from './leoVoiceProfile';

export type PresentationIntentType =
  | 'open_book'
  | 'next'
  | 'prev'
  | 'goto_spread'
  | 'maximize'
  | 'focus_left'
  | 'focus_right'
  | 'normal_view'
  | 'toggle_flap'
  | 'close_book'
  | 'greet_audience'
  | 'unknown';

export interface ParsedPresentationIntent {
  type: PresentationIntentType;
  language: VoiceCommandLanguage;
  rawTranscript: string;
  cleanedCommand: string;
  hadWakeWord: boolean;
  targetSpread?: number;
  targetLabel?: string;
  flapAction?: 'open' | 'close' | 'toggle';
}

export const MAX_VOICE_STT_ALTERNATIVES = 4;

// Ported & refined from ReFourX intentParser.ts fuzzy Indonesian wake-word patterns
const WAKE_FILLER_PREFIX = '(?:(?:eh|uh|nah|bang|bro|tolong|coba|yo|silakan)\\s+){0,2}';
const WAKE_GREETING_WORD = '(?:halo|hallo|helo|hello|hey|hei|hai|hi|ok|oke|okay|elo|alo|bang|bro|yo)';
const WAKE_PHONETIC_LEO = '(?:leo|lio|lewo|leyo|liyo|liu|lelo|leow|cleo|rio|neo|theo|deo)';
const WAKE_MERGED_GLITCH =
  '(?:haloleo|haileo|heyleo|heylo|hileo|okleo|okeleo|helloleo|heloleo|halolio|hellolio|heylio|haloneo|halorio)';

const WAKE_PREFIX_RE = new RegExp(
  `^\\s*${WAKE_FILLER_PREFIX}(?:${WAKE_GREETING_WORD}\\s*[,:]?\\s*${WAKE_PHONETIC_LEO}\\b|${WAKE_MERGED_GLITCH}\\b|${WAKE_PHONETIC_LEO}\\b[,:]?)\\s*`,
  'i'
);

const WAKE_ANYWHERE_RE = new RegExp(
  `(?:^|\\b)(?:${WAKE_GREETING_WORD}\\s*[,:]?\\s*${WAKE_PHONETIC_LEO}\\b|${WAKE_MERGED_GLITCH}\\b|${WAKE_PHONETIC_LEO}\\b)`,
  'i'
);

const STANDALONE_GREET_WAKE_RE = new RegExp(
  `^\\s*${WAKE_FILLER_PREFIX}(?:${WAKE_GREETING_WORD}\\s*[,:]?\\s*${WAKE_PHONETIC_LEO}|${WAKE_MERGED_GLITCH})\\s*[!.,?]*$`,
  'i'
);

const NUMBER_WORD_MAP: Record<string, number> = {
  nol: 0,
  cover: 0,
  sampul: 0,
  awal: 0,
  satu: 1,
  pertama: 1,
  one: 1,
  dua: 2,
  kedua: 2,
  two: 2,
  tiga: 3,
  ketiga: 3,
  three: 3,
  empat: 4,
  keempat: 4,
  four: 4,
  lima: 5,
  kelima: 5,
  five: 5,
  enam: 6,
  keenam: 6,
  six: 6,
  tujuh: 7,
  ketujuh: 7,
  seven: 7,
  delapan: 8,
  kedelapan: 8,
  eight: 8,
};

function parseSpreadNumberFromText(text: string): number | null {
  const digitMatch = text.match(/\b([0-8])\b/);
  if (digitMatch) {
    return Number(digitMatch[1]);
  }
  for (const [word, num] of Object.entries(NUMBER_WORD_MAP)) {
    const re = new RegExp(`\\b${word}\\b`, 'i');
    if (re.test(text)) return num;
  }
  return null;
}

export function extractCommandAfterWake(raw: string): { hadWakeWord: boolean; cleaned: string; isStandaloneGreeting: boolean } {
  const trimmed = (raw || '').trim();
  if (!trimmed) return { hadWakeWord: false, cleaned: '', isStandaloneGreeting: false };

  if (STANDALONE_GREET_WAKE_RE.test(trimmed)) {
    return { hadWakeWord: true, cleaned: '', isStandaloneGreeting: true };
  }

  if (WAKE_PREFIX_RE.test(trimmed)) {
    const cleaned = trimmed.replace(WAKE_PREFIX_RE, '').trim();
    return { hadWakeWord: true, cleaned, isStandaloneGreeting: false };
  }

  const anyMatch = trimmed.match(WAKE_ANYWHERE_RE);
  if (anyMatch && anyMatch.index !== undefined) {
    const after = trimmed.slice(anyMatch.index + anyMatch[0].length).replace(/^[,:\s]+/, '').trim();
    const before = trimmed.slice(0, anyMatch.index).trim();
    const combined = after || before;
    return { hadWakeWord: true, cleaned: combined, isStandaloneGreeting: !combined };
  }

  return { hadWakeWord: false, cleaned: trimmed, isStandaloneGreeting: false };
}

export function parsePresentationIntent(
  rawTranscript: string,
  requireWakeWord = false
): ParsedPresentationIntent {
  const raw = (rawTranscript || '').trim();
  const language: VoiceCommandLanguage = 'id-ID';
  const { hadWakeWord, cleaned, isStandaloneGreeting } = extractCommandAfterWake(raw);

  if (requireWakeWord && !hadWakeWord) {
    return {
      type: 'unknown',
      language,
      rawTranscript: raw,
      cleanedCommand: cleaned,
      hadWakeWord: false,
    };
  }

  const cmd = cleaned.toLowerCase().replace(/[?!.,]+$/g, '').trim();

  // 1. Greeting / Audience intro
  if (
    isStandaloneGreeting ||
    /\b(kenalan|perkenalan|perkenalkan|sapa|sapaan|audiens|audience|dosen|halo|hallo|hai|hey|hello|intro|siapa kamu|siapa lo)\b/i.test(
      cmd
    )
  ) {
    return {
      type: 'greet_audience',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd || 'halo leo',
      hadWakeWord,
      targetLabel: 'Sapa Audiens',
    };
  }

  // 2. Focus Left / Right (check BEFORE general zoom/maximize or halaman!)
  if (/\b(fokus|zoom|lihat|perbesar|buka)?\s*(halaman\s+)?kiri\b/i.test(cmd) || /\bfocus\s+left\b/i.test(cmd)) {
    return {
      type: 'focus_left',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord,
      targetLabel: 'Fokus Kiri',
    };
  }

  if (/\b(fokus|zoom|lihat|perbesar|buka)?\s*(halaman\s+)?kanan\b/i.test(cmd) || /\bfocus\s+right\b/i.test(cmd)) {
    return {
      type: 'focus_right',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord,
      targetLabel: 'Fokus Kanan',
    };
  }

  // 3. Normal / Minimize view
  if (/\b(normal|perkecil|kecilkan|minimize|keluar zoom|keluar fokus|reset tampilan|tampilan normal|default)\b/i.test(cmd)) {
    return {
      type: 'normal_view',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord,
      targetLabel: 'Mode Normal',
    };
  }

  // 4. Maximize / Zoom
  if (/\b(perbesar|maximize|maksimal|maksimalkan|zoom|besar|besarin|gede|gedein|layar penuh|fullscreen)\b/i.test(cmd)) {
    return {
      type: 'maximize',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord,
      targetLabel: 'Mode Maximize',
    };
  }

  // 5. Interactive Fold-Out Flap control
  if (/\b(flap|kartu lipat|lipatan|the wall|kartu rahasia)\b/i.test(cmd)) {
    const isClose = /\b(tutup|lipat|close)\b/i.test(cmd);
    const isOpen = /\b(buka|open|lihat)\b/i.test(cmd);
    return {
      type: 'toggle_flap',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord,
      flapAction: isClose ? 'close' : isOpen ? 'open' : 'toggle',
      targetLabel: isClose ? 'Tutup Flap' : 'Buka Flap',
    };
  }

  // 6. Close / Ending
  if (/\b(tutup|selesai|akhir|penutup|terima kasih|finish|close|end)\b/i.test(cmd) && !/\b(flap|zoom)\b/i.test(cmd)) {
    return {
      type: 'close_book',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord,
      targetSpread: 8,
      targetLabel: 'Penutup',
    };
  }

  // 7. Specific Jump / Go To Chapter or Page
  if (/\b(bab\s*(1|satu)|kekuatan|eksternal|internal|metafora)\b/i.test(cmd)) {
    return {
      type: 'goto_spread',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord,
      targetSpread: 2,
      targetLabel: 'BAB 1 (Spread 2)',
    };
  }

  if (/\b(lewin|kurt|tiga langkah|3 langkah|unfreezing|refreezing|model klasik)\b/i.test(cmd)) {
    return {
      type: 'goto_spread',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord,
      targetSpread: 3,
      targetLabel: 'Model Kurt Lewin (Spread 3)',
    };
  }

  if (/\b(bab\s*(2|dua)|menolak|resistensi|perlawanan)\b/i.test(cmd)) {
    return {
      type: 'goto_spread',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord,
      targetSpread: 4,
      targetLabel: 'BAB 2 (Spread 4)',
    };
  }

  if (/\b(bab\s*(3|tiga)|stres|stress|mengatasi resistensi)\b/i.test(cmd)) {
    const isStrategiStres = /\b(individu|organisasional|pendekatan|4 kartu|empat kartu)\b/i.test(cmd);
    return {
      type: 'goto_spread',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord,
      targetSpread: isStrategiStres ? 6 : 5,
      targetLabel: isStrategiStres ? 'Strategi Stres (Spread 6)' : 'BAB 3 (Spread 5)',
    };
  }

  if (/\b(kesimpulan|pembelajar|peluang|ringkasan|rangkuman)\b/i.test(cmd)) {
    return {
      type: 'goto_spread',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord,
      targetSpread: 7,
      targetLabel: 'Kesimpulan (Spread 7)',
    };
  }

  if (/\b(kelompok|anggota|tim|nim|nama|perkenalan kelompok)\b/i.test(cmd)) {
    return {
      type: 'goto_spread',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord,
      targetSpread: 1,
      targetLabel: 'Kelompok (Spread 1)',
    };
  }

  if (/\b(cover|sampul|depan|ulang dari awal)\b/i.test(cmd)) {
    return {
      type: 'goto_spread',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord,
      targetSpread: 0,
      targetLabel: 'Cover Depan',
    };
  }

  if (/\b(ke|halaman|spread|slide|page|pindah|loncat|lompat)\b/i.test(cmd)) {
    const num = parseSpreadNumberFromText(cmd);
    if (num !== null) {
      const clamped = Math.max(0, Math.min(8, num));
      return {
        type: 'goto_spread',
        language,
        rawTranscript: raw,
        cleanedCommand: cmd,
        hadWakeWord,
        targetSpread: clamped,
        targetLabel: clamped === 0 ? 'Cover' : clamped === 8 ? 'Penutup' : `Spread ${clamped}`,
      };
    }
  }

  // 8. Open Book / Start
  if (/\b(buka|mulai|start|open|gas|ayo mulai)\b/i.test(cmd)) {
    return {
      type: 'open_book',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord,
      targetSpread: 1,
      targetLabel: 'Buka Paspor',
    };
  }

  // 9. Next / Forward
  if (/\b(next|lanjut|lanjutkan|selanjutnya|berikutnya|maju|terus|geser|slide berikutnya|halaman berikutnya|ganti)\b/i.test(cmd)) {
    return {
      type: 'next',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord,
      targetLabel: 'Next',
    };
  }

  // 10. Prev / Back
  if (/\b(prev|previous|balik|kembali|sebelumnya|mundur|back|sebelum|ulang)\b/i.test(cmd)) {
    return {
      type: 'prev',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord,
      targetLabel: 'Prev',
    };
  }

  return {
    type: 'unknown',
    language,
    rawTranscript: raw,
    cleanedCommand: cmd,
    hadWakeWord,
  };
}

export function selectBestPresentationAlternative(
  candidates: readonly string[],
  requireWakeWord: boolean
): { transcript: string; intent: ParsedPresentationIntent } | null {
  let fallback: { transcript: string; intent: ParsedPresentationIntent } | null = null;
  for (const raw of candidates) {
    const clean = (raw || '').trim();
    if (!clean) continue;
    const intent = parsePresentationIntent(clean, requireWakeWord);
    if (intent.type !== 'unknown') {
      return { transcript: clean, intent };
    }
    if (!fallback && (!requireWakeWord || intent.hadWakeWord)) {
      fallback = { transcript: clean, intent };
    }
  }
  return fallback;
}
