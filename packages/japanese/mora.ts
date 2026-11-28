/**
 * Accurately calculates Japanese mora count from text.
 * Small kana (ゃ, ゅ, ょ, ぁ, etc.) combine with preceding kana and do not add a mora.
 * っ (sokuon) adds 1 mora.
 * ー (chouonpu) adds 1 mora.
 * Kanji are approximated as 2 morae each on average when unparsed.
 */
export function calculateMoraCount(text: string): number {
  const cleaned = text.replace(/[\s\p{P}\p{S}a-zA-Z0-9]/gu, "");
  let mora = 0;
  const smallKana = new Set([
    "ゃ", "ゅ", "ょ", "ぁ", "ぃ", "ぅ", "ぇ", "ぉ",
    "ャ", "ュ", "ョ", "ァ", "ィ", "ゥ", "ェ", "ォ",
  ]);

  for (let i = 0; i < cleaned.length; i++) {
    const char = cleaned[i];
    if (smallKana.has(char)) {
      // Combines with preceding mora
      continue;
    }
    // Kanji typically counts as 2 morae (e.g. 日本 = に+ほん = 3, 勉強 = べ+ん+きょ+う = 4)
    if (/^[\u4E00-\u9FFF]$/.test(char)) {
      mora += 2;
    } else {
      mora += 1;
    }
  }

  return Math.max(1, mora);
}

export function calculateSpeechRate(
  moraCount: number,
  durationSeconds: number
): number {
  if (durationSeconds <= 0) return 0;
  const rate = moraCount / durationSeconds;
  return Math.round(rate * 10) / 10;
}

export function evaluateFluencyTier(
  speechRateMoraPerSec: number
): "A+" | "A" | "B+" | "B" | "C" {
  if (speechRateMoraPerSec >= 6.5) return "A+";
  if (speechRateMoraPerSec >= 5.0) return "A";
  if (speechRateMoraPerSec >= 3.8) return "B+";
  if (speechRateMoraPerSec >= 2.5) return "B";
  return "C";
}
