const MEASURE = /\d+(?:[.,]\d+)?\s*(?:kg|g|ml|l|un|pct|cx)\b/g;
const ONE_UNIT = /(^|[^\d.,])0*1\s*un\b/g;

function simplify(text: string): string {
  return text
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .map((word) => (word.length > 3 ? word.replace(/s$/, '') : word))
    .join(' ');
}

export function plainText(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function sizeText(name: string): string {
  return plainText(name).replace(ONE_UNIT, '$1 ');
}

export function measureKey(name: string): string {
  const measures = sizeText(name).match(MEASURE) ?? [];
  return measures.map((measure) => measure.replace(/\s/g, '').replace(',', '.')).sort().join(' ');
}

export function sizeKey(name: string): string {
  return measureKey(plainText(name).replace(/(\d)\s*lts?\b/g, '$1l'));
}

export function itemKey(name: string): string {
  const plain = plainText(name);
  return simplify(plain.replace(MEASURE, ' ')) || simplify(plain) || plain.trim();
}
