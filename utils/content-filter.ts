const OBJECTIONABLE_PHRASES = [
  '死ね',
  'しね',
  '殺す',
  'ころす',
  'クソ',
  'くそ',
  'ちんこ',
  'まんこ',
  'fuck',
  'shit',
  'bitch',
  'nigger',
  'faggot',
];

export const OBJECTIONABLE_CONTENT_MESSAGE =
  '不適切な表現が含まれているため送信できません';

/** 投稿・コメントに不適切な表現が含まれるとき、送信できない旨を返す。 */
export function objectionableContentMessage(text: string): string | null {
  const compact = text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\u3000._\-*]/g, '');
  const found = OBJECTIONABLE_PHRASES.some((phrase) =>
    compact.includes(phrase.toLowerCase()),
  );
  return found ? OBJECTIONABLE_CONTENT_MESSAGE : null;
}
