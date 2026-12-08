// Contrato en ../../../../engineering/specs/03-columns.md

const NEWLINE_PATTERN = /\r\n|\r|\n/g;
const NOWRAP_NEWLINE_REPLACEMENT = '↵';

export function applyNoWrapSubstitution(text: string): string {
  return text.replace(NEWLINE_PATTERN, NOWRAP_NEWLINE_REPLACEMENT);
}
