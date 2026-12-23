const MEASURE = /\d+(?:[.,]\d+)?\s*(?:kg|g|ml|l|un|pct|cx)\b/g;

function simplify(text: string): string {
  return text
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .map((word) => (word.length > 3 ? word.replace(/s$/, '') : word))
    .join(' ');
}

export function itemKey(name: string): string {
  const plain = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return simplify(plain.replace(MEASURE, ' ')) || simplify(plain) || plain.trim();
}
