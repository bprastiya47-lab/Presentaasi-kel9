import type { VoiceCommandLanguage } from './leoVoiceProfile';

export type PresentationIntentType =
  | 'wake_ack'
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
  | 'introduce_group'
  | 'explain_current'
  | 'ask_topic'
  | 'stop_speaking'
  | 'toggle_fullscreen'
  | 'font_zoom'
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
  fontAction?: 'increase' | 'decrease' | 'reset';
  topicQuery?: string;
  isDirectTrigger?: boolean;
  isFastExecutable?: boolean;
}

export interface ParseIntentOptions {
  requireWakeWord?: boolean;
  allowDirectFarFieldTriggers?: boolean;
}

export const MAX_VOICE_STT_ALTERNATIVES = 8;

// ============================================================================
// 1. LIGHTWEIGHT LEVENSHTEIN FUZZY MATCHER (FAR-FIELD 5–10M PHONETIC RESILIENCE)
// ============================================================================

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  const al = a.length;
  const bl = b.length;
  if (al === 0) return bl;
  if (bl === 0) return al;
  if (Math.abs(al - bl) > 2) return Math.abs(al - bl);

  const prev = new Array<number>(bl + 1);
  const curr = new Array<number>(bl + 1);
  for (let j = 0; j <= bl; j++) prev[j] = j;

  for (let i = 1; i <= al; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= bl; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= bl; j++) prev[j] = curr[j];
  }
  return prev[bl];
}

export function isFuzzyWordMatch(token: string, target: string, maxDist = 1): boolean {
  const cleanToken = token.toLowerCase().replace(/[^a-z0-9]/g, '');
  const cleanTarget = target.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!cleanToken || !cleanTarget) return false;
  if (cleanToken === cleanTarget) return true;
  if (Math.abs(cleanToken.length - cleanTarget.length) > maxDist) return false;
  return levenshteinDistance(cleanToken, cleanTarget) <= maxDist;
}

// ============================================================================
// 2. FAR-FIELD WAKE WORD & MERGED STT GLITCHES
// ============================================================================

const WAKE_FILLER_WORDS = new Set([
  'eh',
  'uh',
  'nah',
  'bang',
  'bro',
  'mas',
  'tolong',
  'coba',
  'yo',
  'silakan',
  'woy',
  'woi',
  'hei',
  'hai',
  'hey',
  'hi',
  'halo',
  'hallo',
  'helo',
  'hello',
  'ok',
  'oke',
  'okay',
  'elo',
  'alo',
]);

const WAKE_GREETING_WORDS = new Set([
  'halo',
  'hallo',
  'helo',
  'hello',
  'hey',
  'hei',
  'hai',
  'hi',
  'ok',
  'oke',
  'okay',
  'elo',
  'alo',
  'woi',
  'woy',
  'yo',
  'bang',
  'bro',
  'mas',
]);

// Explicit exact phonetic list for "Leo" at 5–10m in echoing classrooms
const EXACT_WAKE_PHONETIC_SET = new Set([
  'leo',
  'lio',
  'lewo',
  'leyo',
  'liyo',
  'liu',
  'lelo',
  'leow',
  'leoo',
  'liou',
  'leong',
  'leot',
  'leos',
  'lewa',
  'cleo',
  'rio',
  'riyo',
  'neo',
  'theo',
  'deo',
  'geo',
  'reo',
  'tio',
  'nio',
  'lia',
  'leok',
  'leoh',
  'leon',
  'lion',
  'lilo',
  'bio',
  'mio',
  'zio',
  'kio',
  'gio',
  'dio',
  'fio',
  'pio',
  'sio',
  'vio',
  'wio',
  'yio',
  'reno',
  'belo',
  'gelo',
  'leho',
  'helo',
  'dewo',
  'rewo',
  'tewo',
  'fleo',
  'pleo',
  'bleo',
  'aleo',
  'oleo',
  'ileo',
  'eleo',
  'nero',
  'vero',
]);

// Merged greetings + Leo
const MERGED_GREET_LEO_SET = new Set([
  'haloleo',
  'haileo',
  'heyleo',
  'heylo',
  'hileo',
  'okleo',
  'okeleo',
  'helloleo',
  'heloleo',
  'halolio',
  'hellolio',
  'heylio',
  'haloneo',
  'halorio',
  'woileo',
  'yoleo',
  'bangleo',
]);

// Merged STT glitches where Chrome glues "leo" + command into one token
const MERGED_LEO_COMMAND_MAP: Record<string, string> = {
  lionex: 'next',
  leonex: 'next',
  leonek: 'next',
  leoneks: 'next',
  lioneks: 'next',
  lioneck: 'next',
  leone: 'next',
  leolan: 'lanjut',
  liolan: 'lanjut',
  leobuka: 'buka',
  liobuka: 'buka',
  leobalik: 'balik',
  liobalik: 'balik',
  leoprev: 'prev',
  lioprev: 'prev',
  leozoom: 'maximize',
  liozoom: 'maximize',
  leokiri: 'fokus kiri',
  liokiri: 'fokus kiri',
  leokanan: 'fokus kanan',
  liokanan: 'fokus kanan',
  leofokus: 'fokus',
  liofokus: 'fokus',
  leonormal: 'normal',
  lionormal: 'normal',
  leotutup: 'tutup',
  liotutup: 'tutup',
  leodiam: 'diam',
  leostop: 'stop',
};

// Presentation vocabulary that can be edit-distance 1 from "leo"/"lio"/"neo"/"rio"
// Blocked as fuzzy wake UNLESS immediately followed by an explicit command word!
const FUZZY_BLOCKLIST_WORDS = new Set([
  'teori',
  'beliau',
  'sebelum',
  'selalu',
  'telo',
  'kilo',
  'solo',
  'pola',
  'bola',
  'ke',
  'di',
  'ini',
  'itu',
  'dan',
  'ada',
  'bisa',
  'jadi',
  'lima',
  'tiga',
  'dua',
  'satu',
  'nol',
  'bab',
  'tim',
  'nim',
  'sop',
  'ayo',
  'oke',
  'iya',
  'ya',
  'no',
  'on',
  'off',
  'dia',
  'kita',
  'kami',
  'bila',
  'cara',
  'rasa',
  'masa',
  'lain',
  'lagi',
  'baru',
  'lama',
  'lalu',
  'lewat',
  'letak',
  'lihat',
  'lebih',
  'oleh',
  'saja',
  'cuma',
  'kalo',
  'jika',
  'maka',
  'agar',
  'atau',
  'dari',
  'pada',
  'yang',
  'bukan',
  'tidak',
  'tapi',
  'halo',
  'hai',
  'hei',
  'hey',
  'hi',
  'ok',
  'bro',
  'mas',
  'pak',
  'bu',
  'bos',
  'gaji',
  'peran',
  'kerja',
  'stres',
  'fokus',
  'buka',
  'tutup',
  'next',
  'prev',
  'zoom',
  'stop',
  'diam',
  'flap',
  'kiri',
  'kanan',
  'maju',
  'balik',
  'cukup',
  'sapa',
]);

// Explicit command starters that can rescue a blocked/ambiguous fuzzy wake word (e.g., "beliau next" -> "leo next")
const EXPLICIT_COMMAND_FOLLOWERS = new Set([
  'next',
  'nex',
  'nek',
  'neks',
  'lanjut',
  'lanjutkan',
  'selanjutnya',
  'berikutnya',
  'maju',
  'prev',
  'pref',
  'balik',
  'kembali',
  'mundur',
  'sebelumnya',
  'buka',
  'mulai',
  'tutup',
  'fokus',
  'zoom',
  'maximize',
  'maksimal',
  'perbesar',
  'perkecil',
  'normal',
  'flap',
  'ringkasan',
  'diam',
  'stop',
  'cukup',
  'jelaskan',
  'jelasin',
  'rangkum',
  'ringkas',
  'sapa',
  'layar',
  'fullscreen',
  'ke',
]);

const CANONICAL_FUZZY_WAKE_TARGETS = ['leo', 'lio', 'neo', 'rio'] as const;

const NUMBER_WORD_MAP: Record<string, number> = {
  nol: 0,
  cover: 0,
  sampul: 0,
  awal: 0,
  depan: 0,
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

function sanitizeToken(token: string): string {
  return token.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function isTokenWakeMatch(
  cleanToken: string,
  nextCleanToken: string | undefined,
  prevCleanToken: string | undefined
): 'exact' | 'greeting_merged' | 'fuzzy' | null {
  if (!cleanToken) return null;

  if (MERGED_GREET_LEO_SET.has(cleanToken)) {
    return 'greeting_merged';
  }

  // "helo" alone without command is usually greeting unless followed by explicit command
  if (cleanToken === 'helo' && !nextCleanToken) {
    return 'exact';
  }

  if (EXACT_WAKE_PHONETIC_SET.has(cleanToken)) {
    // Guard "helo" when followed by "semuanya" / "teman" (not a Leo command)
    if (
      cleanToken === 'helo' &&
      nextCleanToken &&
      !EXPLICIT_COMMAND_FOLLOWERS.has(nextCleanToken) &&
      !['kiri', 'kanan', 'bab', 'slide', 'halaman', 'apa', 'bantu'].includes(nextCleanToken)
    ) {
      return null;
    }
    return 'exact';
  }

  // Rescue common misheard word "beliau" or "teori" ONLY when directly followed by explicit command
  if (FUZZY_BLOCKLIST_WORDS.has(cleanToken)) {
    if (
      (cleanToken === 'beliau' || cleanToken === 'teori') &&
      nextCleanToken &&
      EXPLICIT_COMMAND_FOLLOWERS.has(nextCleanToken)
    ) {
      return 'fuzzy';
    }
    return null;
  }

  // Levenshtein <= 1 against canonical targets for 3..5 char tokens
  if (cleanToken.length >= 2 && cleanToken.length <= 5) {
    for (const target of CANONICAL_FUZZY_WAKE_TARGETS) {
      if (isFuzzyWordMatch(cleanToken, target, 1)) {
        // Require either a greeting prefix ("halo ..."), an explicit follower command, or a 3-letter close phonetic match
        if (
          (prevCleanToken && WAKE_GREETING_WORDS.has(prevCleanToken)) ||
          (nextCleanToken && EXPLICIT_COMMAND_FOLLOWERS.has(nextCleanToken)) ||
          (cleanToken.length === 3 && (cleanToken.startsWith('l') || cleanToken.endsWith('o')))
        ) {
          return 'fuzzy';
        }
      }
    }
  }

  return null;
}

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

// ============================================================================
// 3. WAKE WORD EXTRACTION (EXACT + MERGED + FUZZY)
// ============================================================================

export function extractCommandAfterWake(raw: string): {
  hadWakeWord: boolean;
  cleaned: string;
  isStandaloneLeoOnly: boolean;
  isStandaloneGreeting: boolean;
} {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return { hadWakeWord: false, cleaned: '', isStandaloneLeoOnly: false, isStandaloneGreeting: false };
  }

  const rawTokens = trimmed.split(/\s+/).filter(Boolean);
  const cleanTokens = rawTokens.map(sanitizeToken);

  // 1. Check merged STT glitches anywhere in transcript ("lionex", "leobuka", "leokiri", ...)
  for (let i = 0; i < cleanTokens.length; i++) {
    const mapped = MERGED_LEO_COMMAND_MAP[cleanTokens[i]];
    if (mapped) {
      const restAfter = rawTokens.slice(i + 1).join(' ').trim();
      const combined = restAfter ? `${mapped} ${restAfter}` : mapped;
      return {
        hadWakeWord: true,
        cleaned: combined,
        isStandaloneLeoOnly: false,
        isStandaloneGreeting: false,
      };
    }
  }

  // 2. Scan RIGHT-TO-LEFT so the most recent "Leo" call in a long continuous buffer always wins!
  for (let i = cleanTokens.length - 1; i >= 0; i--) {
    const prev = i > 0 ? cleanTokens[i - 1] : undefined;
    const next = i + 1 < cleanTokens.length ? cleanTokens[i + 1] : undefined;
    const matchKind = isTokenWakeMatch(cleanTokens[i], next, prev);

    if (matchKind) {
      const beforeTokens = rawTokens.slice(0, i);
      const afterTokens = rawTokens.slice(i + 1);
      const beforeClean = cleanTokens.slice(0, i);

      const beforeOnlyFillers = beforeClean.every((t) => WAKE_FILLER_WORDS.has(t));
      const hadGreetingBefore =
        matchKind === 'greeting_merged' ||
        (beforeOnlyFillers &&
          beforeClean.some((t) =>
            ['halo', 'hallo', 'helo', 'hello', 'hey', 'hei', 'hai', 'hi'].includes(t)
          ));

      if (afterTokens.length === 0) {
        if (beforeOnlyFillers) {
          if (hadGreetingBefore && cleanTokens[i] !== 'helo') {
            return {
              hadWakeWord: true,
              cleaned: '',
              isStandaloneLeoOnly: false,
              isStandaloneGreeting: true,
            };
          }
          return {
            hadWakeWord: true,
            cleaned: '',
            isStandaloneLeoOnly: true,
            isStandaloneGreeting: false,
          };
        }

        // Check if the immediate 1-2 words before "Leo" are a trailing command (e.g., "cukup Leo", "lanjut Leo", "stop Leo")
        const trailingTailClean = beforeClean.slice(-2);
        const trailingTailRaw = beforeTokens.slice(-2).join(' ').replace(/[,:\s]+$/g, '').trim();
        const isTrailingShortCommand =
          trailingTailClean.some((t) => EXPLICIT_COMMAND_FOLLOWERS.has(t)) &&
          beforeTokens.length <= 3;

        if (isTrailingShortCommand) {
          return {
            hadWakeWord: true,
            cleaned: trailingTailRaw,
            isStandaloneLeoOnly: false,
            isStandaloneGreeting: false,
          };
        }

        // Presenter finished explaining something and called "Leo!" at the end -> pure wake call!
        return {
          hadWakeWord: true,
          cleaned: '',
          isStandaloneLeoOnly: true,
          isStandaloneGreeting: false,
        };
      }

      const afterStr = afterTokens.join(' ').replace(/^[,:\s]+/g, '').trim();
      return {
        hadWakeWord: true,
        cleaned: afterStr,
        isStandaloneLeoOnly: !afterStr,
        isStandaloneGreeting: false,
      };
    }
  }

  return {
    hadWakeWord: false,
    cleaned: trimmed,
    isStandaloneLeoOnly: false,
    isStandaloneGreeting: false,
  };
}

// ============================================================================
// 4. DIRECT FAR-FIELD TRIGGER PHRASES (2+ WORD UNAMBIGUOUS PHRASES WITHOUT WAKE)
// ============================================================================

function matchDirectFarFieldTrigger(raw: string): ParsedPresentationIntent | null {
  const cmd = raw.toLowerCase().replace(/[?!.,]+$/g, '').trim();
  const language: VoiceCommandLanguage = 'id-ID';

  if (/\b(stop\s+bicara|berhenti\s+bicara|diam\s+dulu)\b/i.test(cmd)) {
    return {
      type: 'stop_speaking',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord: false,
      targetLabel: 'Stop Suara',
      isDirectTrigger: true,
      isFastExecutable: true,
    };
  }

  if (
    /\b(slide\s+(selanjutnya|berikutnya)|halaman\s+(selanjutnya|berikutnya)|pindah\s+slide|geser\s+halaman|lanjut\s+slide|ganti\s+slide|next\s+slide)\b/i.test(
      cmd
    )
  ) {
    return {
      type: 'next',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord: false,
      targetLabel: 'Next (Far-Field)',
      isDirectTrigger: true,
      isFastExecutable: true,
    };
  }

  if (
    /\b(slide\s+sebelumnya|halaman\s+sebelumnya|balik\s+slide|kembali\s+slide|prev\s+slide)\b/i.test(
      cmd
    )
  ) {
    return {
      type: 'prev',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord: false,
      targetLabel: 'Prev (Far-Field)',
      isDirectTrigger: true,
      isFastExecutable: true,
    };
  }

  if (/\b(buka\s+(buku|presentasi|paspor)|mulai\s+presentasi)\b/i.test(cmd)) {
    return {
      type: 'open_book',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord: false,
      targetSpread: 1,
      targetLabel: 'Buka Presentasi',
      isDirectTrigger: true,
      isFastExecutable: true,
    };
  }

  if (/\b(tutup\s+(buku|presentasi|paspor))\b/i.test(cmd)) {
    return {
      type: 'close_book',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord: false,
      targetSpread: 8,
      targetLabel: 'Penutup',
      isDirectTrigger: true,
      isFastExecutable: false,
    };
  }

  if (/\b(fokus\s+(halaman\s+)?kiri|zoom\s+(halaman\s+)?kiri)\b/i.test(cmd)) {
    return {
      type: 'focus_left',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord: false,
      targetLabel: 'Fokus Kiri',
      isDirectTrigger: true,
      isFastExecutable: true,
    };
  }

  if (/\b(fokus\s+(halaman\s+)?kanan|zoom\s+(halaman\s+)?kanan)\b/i.test(cmd)) {
    return {
      type: 'focus_right',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord: false,
      targetLabel: 'Fokus Kanan',
      isDirectTrigger: true,
      isFastExecutable: true,
    };
  }

  if (/\b(tampilan\s+normal|mode\s+normal|keluar\s+zoom|keluar\s+fokus|kembali\s+normal)\b/i.test(cmd)) {
    return {
      type: 'normal_view',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord: false,
      targetLabel: 'Mode Normal',
      isDirectTrigger: true,
      isFastExecutable: true,
    };
  }

  if (/\b(mode\s+maximize|maximize\s+buku|perbesar\s+(buku|tampilan))\b/i.test(cmd)) {
    return {
      type: 'maximize',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord: false,
      targetLabel: 'Mode Maximize',
      isDirectTrigger: true,
      isFastExecutable: true,
    };
  }

  if (/\b(mode\s+layar\s+penuh|layar\s+penuh)\b/i.test(cmd)) {
    return {
      type: 'toggle_fullscreen',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord: false,
      targetLabel: 'Layar Penuh',
      isDirectTrigger: true,
      isFastExecutable: true,
    };
  }

  if (
    /\b(((buka|tutup|lihat)\s+)?(kartu\s+lipat|flap|ringkasan(\s+sinyal)?))\b/i.test(cmd)
  ) {
    const isClose = /\b(tutup|lipat|close)\b/i.test(cmd);
    const isOpen = /\b(buka|open|lihat)\b/i.test(cmd);
    return {
      type: 'toggle_flap',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord: false,
      flapAction: isClose ? 'close' : isOpen ? 'open' : 'toggle',
      targetLabel: isClose ? 'Tutup Ringkasan' : isOpen ? 'Buka Ringkasan' : 'Ringkasan',
      isDirectTrigger: true,
      isFastExecutable: true,
    };
  }

  if (
    /\b((perkenalkan|kenalkan|kenalin|sebutkan|bacakan|intro|introduction|perkenalan)\s+(nama\s+)?(anggota\s+)?(kelompok|tim)|perkenalkan\s+anggota|kenalin\s+anggota)\b/i.test(
      cmd
    )
  ) {
    return {
      type: 'introduce_group',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord: false,
      targetSpread: 1,
      targetLabel: 'Intro Kelompok',
      isDirectTrigger: true,
      isFastExecutable: false,
    };
  }

  if (/\b(sapa\s+(audiens|pak\s+ziyadi|teman))\b/i.test(cmd)) {
    return {
      type: 'greet_audience',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord: false,
      targetLabel: 'Sapa Audiens',
      isDirectTrigger: true,
      isFastExecutable: false,
    };
  }

  if (/\b((jelaskan|jelasin|rangkum)\s+(halaman|slide)\s+ini)\b/i.test(cmd)) {
    return {
      type: 'explain_current',
      language,
      rawTranscript: raw,
      cleanedCommand: cmd,
      hadWakeWord: false,
      targetLabel: 'Rangkum Slide Ini',
      isDirectTrigger: true,
      isFastExecutable: false,
    };
  }

  if (/\b(ke|pindah\s+ke)\s+(bab\s*(1|satu|2|dua|3|tiga)|kurt\s+lewin|lewin|kesimpulan|penutup|kelompok)\b/i.test(cmd)) {
    const jumped = classifySingleClause(cmd, raw, false);
    if (jumped.type === 'goto_spread') {
      return { ...jumped, isDirectTrigger: true };
    }
  }

  return null;
}

// ============================================================================
// 5. SINGLE-CLAUSE COMMAND CLASSIFIER
// ============================================================================

const FAST_EXECUTABLE_TYPES = new Set<PresentationIntentType>([
  'open_book',
  'next',
  'prev',
  'goto_spread',
  'maximize',
  'focus_left',
  'focus_right',
  'normal_view',
  'toggle_flap',
  'stop_speaking',
  'toggle_fullscreen',
  'font_zoom',
]);

function classifySingleClause(
  clause: string,
  rawTranscript: string,
  hadWakeWord: boolean
): ParsedPresentationIntent {
  const language: VoiceCommandLanguage = 'id-ID';
  const cmd = clause.toLowerCase().replace(/[?!.,]+$/g, '').trim();

  const make = (
    type: PresentationIntentType,
    extra: Partial<ParsedPresentationIntent> = {}
  ): ParsedPresentationIntent => ({
    type,
    language,
    rawTranscript,
    cleanedCommand: cmd,
    hadWakeWord,
    isFastExecutable: FAST_EXECUTABLE_TYPES.has(type),
    ...extra,
  });

  if (!cmd) {
    return make('unknown');
  }

  // 0. Stop Speaking / Barge-in ("Leo diam", "Leo stop", "cukup Leo")
  if (
    /\b(diam|diem|stop|berhenti|cukup|sudah cukup|hening|matikan suara|stop bicara|jangan bicara|mute)\b/i.test(
      cmd
    ) &&
    !/\b(tidur cukup|waktu cukup)\b/i.test(cmd)
  ) {
    return make('stop_speaking', { targetLabel: 'Stop Suara' });
  }

  // 1. Smart Presenter Assistant — Explain / Summarize Current Slide
  if (
    /\b((jelaskan|jelasin|rangkum|ringkas|ringkaskan|bacakan)\s+(halaman|slide|materi|spread|bagian)?\s*(ini|sekarang)?|bantu\s+(jelasin|jelaskan|rangkum|ringkas)|apa\s+isi\s+(halaman|slide)\s+ini|(jelasin|jelaskan|rangkum)\s+dong)\b/i.test(
      cmd
    ) &&
    !/\b(tentang|kurt|lewin|stres|stress|resistensi|metafora|pembelajar|kelompok)\b/i.test(cmd)
  ) {
    return make('explain_current', {
      targetLabel: 'Rangkum Slide Ini',
      isFastExecutable: false,
    });
  }

  // 2. Smart Presenter Assistant — Ask Specific Topic Question
  const isQuestionForm =
    /\b(apa\s+itu|apa\s+beda|apa\s+bedanya|apa\s+perbedaan|apa\s+solusi|apa\s+saja|kenapa|mengapa|bagaimana\s+cara|jelaskan\s+tentang|jelasin\s+tentang|ceritakan\s+tentang|pengertian\s+dari|siapa\s+saja)\b/i.test(
      cmd
    );
  const hasKnownTopic =
    /\b(lewin|kurt|unfreezing|refreezing|stres|stress|burnout|resistensi|penolakan|perlawanan|overt|implicit|metafora|perairan tenang|arung jeram|perubahan organisasi|pembelajar|learning organization|kelompok|anggota)\b/i.test(
      cmd
    );

  if (isQuestionForm && hasKnownTopic) {
    return make('ask_topic', {
      topicQuery: cmd,
      targetLabel: 'Jawab Topik',
      isFastExecutable: false,
    });
  }

  // 2.5 Dedicated Group Members Introduction ("leo perkenalkan kelompok", "leo kenalin anggota", "leo intro kelompok", "leo sebutkan nama kelompok")
  if (
    /\b(perkenalkan|kenalkan|kenalin|perkenalan|intro|introduction|sebutkan|bacakan|siapa\s+saja)\b/i.test(
      cmd
    ) &&
    /\b(kelompok|anggota|tim|nama|member|personel)\b/i.test(cmd)
  ) {
    return make('introduce_group', {
      targetSpread: 1,
      targetLabel: 'Intro Kelompok',
      isFastExecutable: false,
    });
  }

  // 3. Audience greeting / intro ("leo sapa audiens", "leo sapa pak ziyadi", "leo kenalan")
  if (
    /\b(kenalan|perkenalan|perkenalkan|sapa|sapaan|audiens|audience|dosen|ziyadi|intro|siapa kamu|siapa lo|tes suara)\b/i.test(
      cmd
    )
  ) {
    return make('greet_audience', {
      targetLabel: 'Sapa Audiens',
      isFastExecutable: false,
    });
  }

  // 4. Font Zoom ("Leo perbesar teks", "Leo perkecil teks") — check BEFORE maximize/normal!
  if (/\b(teks|huruf|font|tulisan)\b/i.test(cmd)) {
    if (/\b(perbesar|besar|besarin|naik|tambah|gede|zoom in|\+)\b/i.test(cmd)) {
      return make('font_zoom', { fontAction: 'increase', targetLabel: 'Perbesar Teks' });
    }
    if (/\b(perkecil|kecil|kecilin|turun|kurang|zoom out|-)\b/i.test(cmd)) {
      return make('font_zoom', { fontAction: 'decrease', targetLabel: 'Perkecil Teks' });
    }
    if (/\b(normal|reset|default)\b/i.test(cmd)) {
      return make('font_zoom', { fontAction: 'reset', targetLabel: 'Reset Teks' });
    }
  }

  // 5. Fullscreen Toggle ("Leo layar penuh", "Leo fullscreen")
  if (/\b(layar penuh|fullscreen|full screen|mode penuh)\b/i.test(cmd)) {
    return make('toggle_fullscreen', { targetLabel: 'Layar Penuh' });
  }

  // 6. Focus Left / Right
  if (
    /\b(fokus|zoom|lihat|perbesar|buka|geser)?\s*(halaman\s+|sisi\s+)?kiri\b/i.test(cmd) ||
    /\bfocus\s+left\b/i.test(cmd)
  ) {
    return make('focus_left', { targetLabel: 'Fokus Kiri' });
  }

  if (
    /\b(fokus|zoom|lihat|perbesar|buka|geser)?\s*(halaman\s+|sisi\s+)?kanan\b/i.test(cmd) ||
    /\bfocus\s+right\b/i.test(cmd)
  ) {
    return make('focus_right', { targetLabel: 'Fokus Kanan' });
  }

  // 7. Normal / Minimize view
  if (
    /\b(normal|perkecil|kecilkan|minimize|keluar zoom|keluar fokus|reset tampilan|tampilan normal|default|kembali normal)\b/i.test(
      cmd
    )
  ) {
    return make('normal_view', { targetLabel: 'Mode Normal' });
  }

  // 8. Maximize / Zoom book
  if (/\b(perbesar|maximize|maksimal|maksimalkan|zoom|besar|besarin|gede|gedein)\b/i.test(cmd)) {
    return make('maximize', { targetLabel: 'Mode Maximize' });
  }

  // 9. Interactive Fold-Out Flap / Ringkasan control ("ringkasan" toggles open/close, plus buka/tutup ringkasan)
  if (
    /\b(flap|flep|flepnya|kartu lipat|lipatan|the wall|kartu rahasia|ringkasan|ringkasannya|sinyal)\b/i.test(
      cmd
    )
  ) {
    const isClose = /\b(tutup|lipat|close)\b/i.test(cmd);
    const isOpen = /\b(buka|open|lihat)\b/i.test(cmd);
    return make('toggle_flap', {
      flapAction: isClose ? 'close' : isOpen ? 'open' : 'toggle',
      targetLabel: isClose ? 'Tutup Ringkasan' : isOpen ? 'Buka Ringkasan' : 'Ringkasan',
    });
  }

  // 10. Close / Ending (require explicit tutup buku/paspor/presentasi or penutup/selesai so bare "tutup" never hijacks!)
  if (
    /\b(tutup\s+(buku|paspor|presentasi|slide)|selesai|akhir|penutup|terima kasih|finish|close\s+book|end\s+presentation)\b/i.test(
      cmd
    ) &&
    !/\b(flap|kartu|zoom|ringkasan|sinyal)\b/i.test(cmd)
  ) {
    return make('close_book', {
      targetSpread: 8,
      targetLabel: 'Penutup',
      isFastExecutable: false,
    });
  }

  // 11. Specific Jump / Go To Chapter or Page
  if (/\b(bab\s*(1|satu)|kekuatan|eksternal|internal|metafora|perairan|arung jeram)\b/i.test(cmd)) {
    return make('goto_spread', { targetSpread: 2, targetLabel: 'BAB 1 (Spread 2)' });
  }

  if (/\b(lewin|kurt|tiga langkah|3 langkah|unfreezing|refreezing|model klasik)\b/i.test(cmd)) {
    return make('goto_spread', { targetSpread: 3, targetLabel: 'Model Kurt Lewin (Spread 3)' });
  }

  if (/\b(bab\s*(2|dua)|menolak|resistensi|perlawanan|penolakan)\b/i.test(cmd)) {
    return make('goto_spread', { targetSpread: 4, targetLabel: 'BAB 2 (Spread 4)' });
  }

  if (/\b(bab\s*(3|tiga)|stres|stress|mengatasi resistensi|strategi stres)\b/i.test(cmd)) {
    const isStrategiStres = /\b(individu|organisasional|pendekatan|strategi|perusahaan)\b/i.test(cmd);
    return make('goto_spread', {
      targetSpread: isStrategiStres ? 6 : 5,
      targetLabel: isStrategiStres ? 'Strategi Stres (Spread 6)' : 'BAB 3 (Spread 5)',
    });
  }

  if (/\b(kesimpulan|pembelajar|peluang|inti pembahasan|rangkuman)\b/i.test(cmd)) {
    return make('goto_spread', { targetSpread: 7, targetLabel: 'Kesimpulan (Spread 7)' });
  }

  if (/\b(kelompok|anggota|tim|nim|nama|perkenalan kelompok)\b/i.test(cmd)) {
    return make('goto_spread', { targetSpread: 1, targetLabel: 'Kelompok (Spread 1)' });
  }

  if (/\b(cover|sampul|depan|ulang dari awal)\b/i.test(cmd)) {
    return make('goto_spread', { targetSpread: 0, targetLabel: 'Cover Depan' });
  }

  if (/\b(ke|halaman|spread|slide|page|pindah|loncat|lompat)\b/i.test(cmd)) {
    const num = parseSpreadNumberFromText(cmd);
    if (num !== null) {
      const clamped = Math.max(0, Math.min(8, num));
      return make('goto_spread', {
        targetSpread: clamped,
        targetLabel: clamped === 0 ? 'Cover' : clamped === 8 ? 'Penutup' : `Spread ${clamped}`,
      });
    }
  }

  // 12. Open Book / Start
  if (/\b(buka|mulai|start|open|gas|ayo mulai|bukain)\b/i.test(cmd)) {
    return make('open_book', { targetSpread: 1, targetLabel: 'Buka Presentasi' });
  }

  // 13. Next / Forward (including Indonesian far-field phonetic glitches: nek, neks, nex, nexs, net, nes, lanjot)
  if (
    /\b(next|nex|nek|neks|nexs|nekt|nextnya|neksnya|naks|nax|neko|nexo|lanjut|lanjot|lanjutkan|selanjutnya|berikutnya|maju|terus|geser|ganti|pindah slide)\b/i.test(
      cmd
    )
  ) {
    return make('next', { targetLabel: 'Next' });
  }

  // 14. Prev / Back (including far-field glitches: pref, bek, balek)
  if (
    /\b(prev|previous|pref|pre|balik|balek|kembali|sebelumnya|mundur|back|bek|sebelum|ulang)\b/i.test(
      cmd
    )
  ) {
    return make('prev', { targetLabel: 'Prev' });
  }

  // 15. Fuzzy single-word rescue for degraded 10m audio ("net"/"nes"/"text" -> "next", "bale" -> "balik")
  const tokens = cmd.split(/\s+/).filter(Boolean);
  if (tokens.length <= 2) {
    for (const tok of tokens) {
      if (tok.length >= 3 && (isFuzzyWordMatch(tok, 'next', 1) || tok === 'teks')) {
        return make('next', { targetLabel: 'Next' });
      }
      if (tok.length >= 4 && isFuzzyWordMatch(tok, 'lanjut', 1)) {
        return make('next', { targetLabel: 'Next' });
      }
      if (tok.length >= 4 && isFuzzyWordMatch(tok, 'balik', 1)) {
        return make('prev', { targetLabel: 'Prev' });
      }
      if (tok.length >= 4 && isFuzzyWordMatch(tok, 'buka', 1) && tok !== 'suka' && tok !== 'luka') {
        return make('open_book', { targetSpread: 1, targetLabel: 'Buka Presentasi' });
      }
      if (tok.length >= 5 && isFuzzyWordMatch(tok, 'normal', 1)) {
        return make('normal_view', { targetLabel: 'Mode Normal' });
      }
    }
  }

  return make('unknown');
}

// ============================================================================
// 6. MULTI-COMMAND CHAINING ("Leo buka lalu fokus kiri", "Leo ke Kurt Lewin terus buka flap")
// ============================================================================

const CHAIN_SPLITTER_RE =
  /\s+(?:lalu|terus|kemudian|habis\s+itu|setelah\s+itu|dan\s+(?=(?:buka|tutup|fokus|zoom|maximize|maksimal|normal|next|lanjut|prev|balik|kembali|perbesar|perkecil|layar|fullscreen|jelaskan|jelasin|rangkum|ke\s)))/i;

export function splitMultiCommandClauses(cleanedCommand: string): string[] {
  const clean = (cleanedCommand || '').trim();
  if (!clean) return [];

  // Do NOT split topic questions like "apa bedanya stres positif dan negatif"
  if (/\b(apa\s+itu|apa\s+beda|apa\s+bedanya|apa\s+solusi|kenapa|mengapa)\b/i.test(clean)) {
    return [clean];
  }

  const parts = clean
    .split(CHAIN_SPLITTER_RE)
    .map((p) => p.replace(/^(?:dan|terus|lalu|kemudian)\s+/i, '').trim())
    .filter(Boolean);

  return parts.length > 0 ? parts : [clean];
}

export function parsePresentationIntentChain(
  rawTranscript: string,
  options: ParseIntentOptions = {}
): ParsedPresentationIntent[] {
  const { requireWakeWord = false, allowDirectFarFieldTriggers = false } = options;
  const raw = (rawTranscript || '').trim();
  const language: VoiceCommandLanguage = 'id-ID';

  if (!raw) return [];

  const { hadWakeWord, cleaned, isStandaloneLeoOnly, isStandaloneGreeting } =
    extractCommandAfterWake(raw);

  if (requireWakeWord && !hadWakeWord) {
    if (allowDirectFarFieldTriggers) {
      const direct = matchDirectFarFieldTrigger(raw);
      if (direct) return [direct];
    }
    return [
      {
        type: 'unknown',
        language,
        rawTranscript: raw,
        cleanedCommand: cleaned,
        hadWakeWord: false,
      },
    ];
  }

  if (isStandaloneLeoOnly) {
    return [
      {
        type: 'wake_ack',
        language,
        rawTranscript: raw,
        cleanedCommand: 'leo',
        hadWakeWord: true,
        targetLabel: 'Ya, Leo dengar!',
        isFastExecutable: false,
      },
    ];
  }

  if (isStandaloneGreeting) {
    return [
      {
        type: 'greet_audience',
        language,
        rawTranscript: raw,
        cleanedCommand: 'halo leo',
        hadWakeWord: true,
        targetLabel: 'Sapa Audiens',
        isFastExecutable: false,
      },
    ];
  }

  const clauses = splitMultiCommandClauses(cleaned);
  if (clauses.length <= 1) {
    const single = classifySingleClause(cleaned, raw, hadWakeWord);
    // If wake word "Leo" was clearly heard but followed by room echo/filler noise, STILL wake up immediately!
    if (single.type === 'unknown' && hadWakeWord) {
      return [
        {
          type: 'wake_ack',
          language,
          rawTranscript: raw,
          cleanedCommand: 'leo',
          hadWakeWord: true,
          targetLabel: 'Ya, Leo dengar!',
          isFastExecutable: false,
        },
      ];
    }
    return [single];
  }

  const parsedChain: ParsedPresentationIntent[] = [];
  for (const clause of clauses) {
    const intent = classifySingleClause(clause, raw, hadWakeWord);
    if (intent.type !== 'unknown') {
      parsedChain.push(intent);
    }
  }

  if (parsedChain.length === 0) {
    const fallback = classifySingleClause(cleaned, raw, hadWakeWord);
    if (fallback.type === 'unknown' && hadWakeWord) {
      return [
        {
          type: 'wake_ack',
          language,
          rawTranscript: raw,
          cleanedCommand: 'leo',
          hadWakeWord: true,
          targetLabel: 'Ya, Leo dengar!',
          isFastExecutable: false,
        },
      ];
    }
    return [fallback];
  }

  return parsedChain;
}

/**
 * Backward-compatible single-intent wrapper.
 */
export function parsePresentationIntent(
  rawTranscript: string,
  requireWakeWord = false,
  allowDirectFarFieldTriggers = false
): ParsedPresentationIntent {
  const chain = parsePresentationIntentChain(rawTranscript, {
    requireWakeWord,
    allowDirectFarFieldTriggers,
  });
  return (
    chain[0] ?? {
      type: 'unknown',
      language: 'id-ID',
      rawTranscript: (rawTranscript || '').trim(),
      cleanedCommand: '',
      hadWakeWord: false,
    }
  );
}

/**
 * Scores Web Speech API alternatives so actionable commands (and multi-command chains)
 * beat wake-only or unknown alternatives cleanly.
 */
export function selectBestPresentationAlternative(
  candidates: readonly string[],
  requireWakeWord: boolean,
  allowDirectFarFieldTriggers = false
): {
  transcript: string;
  intent: ParsedPresentationIntent;
  intents: ParsedPresentationIntent[];
} | null {
  let bestMatch: {
    transcript: string;
    intent: ParsedPresentationIntent;
    intents: ParsedPresentationIntent[];
    score: number;
  } | null = null;
  let fallback: {
    transcript: string;
    intent: ParsedPresentationIntent;
    intents: ParsedPresentationIntent[];
  } | null = null;

  for (let idx = 0; idx < candidates.length; idx++) {
    const clean = (candidates[idx] || '').trim();
    if (!clean) continue;

    const intents = parsePresentationIntentChain(clean, {
      requireWakeWord,
      allowDirectFarFieldTriggers,
    });
    const primary = intents[0];
    if (!primary) continue;

    if (primary.type !== 'unknown') {
      // Score: real command > wake_ack; multi-command chain gets bonus; earlier STT alt gets slight tie-break
      let score = primary.type === 'wake_ack' ? 40 : 100;
      if (intents.length > 1) score += intents.length * 15;
      if (primary.hadWakeWord) score += 10;
      score -= idx * 2;

      if (!bestMatch || score > bestMatch.score) {
        bestMatch = { transcript: clean, intent: primary, intents, score };
      }
    } else if (!fallback && (!requireWakeWord || primary.hadWakeWord)) {
      fallback = { transcript: clean, intent: primary, intents };
    }
  }

  if (bestMatch) {
    return {
      transcript: bestMatch.transcript,
      intent: bestMatch.intent,
      intents: bestMatch.intents,
    };
  }
  return fallback;
}

/**
 * Checks whether an interim transcript ends with an unfinished connector or prefix word
 * (e.g., "leo buka lalu", "leo ke bab", "leo perbesar") so engine waits ~240ms instead of 75ms.
 */
export function endsWithPendingConnector(transcript: string): boolean {
  const clean = (transcript || '').toLowerCase().trim();
  if (!clean) return false;
  return /\b(lalu|terus|kemudian|dan|habis|setelah|ke|bab|halaman|slide|spread|fokus|kartu|layar|perbesar|perkecil|apa|tentang|sapa|buka|tutup|lihat)\s*$/i.test(
    clean
  );
}
