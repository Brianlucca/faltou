const MINOR = ['de', 'da', 'do', 'das', 'dos', 'com', 'para', 'e'];

function shouting(name: string): boolean {
  const letters = name.match(/\p{L}/gu) ?? [];
  const upper = letters.filter((letter) => letter !== letter.toLowerCase());
  return letters.length > 2 && upper.length / letters.length > 0.7;
}

function wordCase(word: string, index: number): string {
  if (/\d/.test(word)) return word.replace(/(\d)l\b/, '$1L');
  if (word === 'un' || (index > 0 && MINOR.includes(word))) return word;
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export function displayName(name: string): string {
  return shouting(name) ? name.toLowerCase().split(' ').map(wordCase).join(' ') : name;
}
