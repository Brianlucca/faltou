import { parseReceipt, type Receipt } from '../../domain/parseReceipt';

export const MAX_TEXT = 200_000;
const MAX_LINE = 500;

export function readReceipt(text: string): Receipt {
  const lines = text.slice(0, MAX_TEXT).split('\n');
  return parseReceipt(lines.map((line) => line.slice(0, MAX_LINE)).join('\n'));
}
