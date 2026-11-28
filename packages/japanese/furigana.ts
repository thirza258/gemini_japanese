import type { FuriganaSegment } from "@gemini-japanese/types";

/**
 * Parses bracket notation like "今日[きょう]は学校[がっこう]に行[い]きます。"
 * or plain text into structured Furigana segments.
 */
export function parseFurigana(text: string): FuriganaSegment[] {
  if (!text) return [];

  // Match Kanji with bracket furigana: (Kanji)[ruby]
  const regex = /([\u4E00-\u9FAF\u3400-\u4DBF々]+)\[([^\s\]]+)\]/g;
  const segments: FuriganaSegment[] = [];

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    // If there is plain text before this match
    if (match.index > lastIndex) {
      segments.push({
        base: text.slice(lastIndex, match.index),
      });
    }

    segments.push({
      base: match[1],
      ruby: match[2],
    });

    lastIndex = regex.lastIndex;
  }

  // Trailing plain text
  if (lastIndex < text.length) {
    segments.push({
      base: text.slice(lastIndex),
    });
  }

  return segments;
}

/**
 * Strips all furigana annotations to produce clean, plain Japanese text.
 */
export function stripFurigana(text: string): string {
  if (!text) return "";
  return text.replace(/\[([^\s\]]+)\]/g, "");
}

/**
 * Formats furigana segments into HTML ruby tags or formatted text.
 */
export function furiganaToHtml(segments: FuriganaSegment[]): string {
  return segments
    .map((seg) =>
      seg.ruby ? `<ruby>${seg.base}<rt>${seg.ruby}</rt></ruby>` : seg.base
    )
    .join("");
}

/**
 * Formats furigana segments into plain text for speech or display.
 */
export function segmentsToPlain(segments: FuriganaSegment[]): string {
  return segments.map((seg) => seg.base).join("");
}
