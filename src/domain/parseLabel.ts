export type LabelPriceKind = 'unit' | 'wholesale' | 'club';

export type LabelPrice = {
  kind: LabelPriceKind;
  cents: number;
  minQuantity: number | null;
};

export type Label = {
  name: string | null;
  unit: 'un' | 'kg';
  prices: LabelPrice[];
};

type Found = LabelPrice & { per: 'kg' | '100g' | null; old: boolean };

const MAX_LINES = 60;
const MAX_LINE = 200;
const MONEY = /(?<![\d.,/])(R\s?[$S]\s*)?(\d{1,3}(?:\.\d{3})+|\d{1,4})\s?[,.]\s?(\d{2})(?![\d%]|[./]\d)/gi;
const WHOLESALE = /atacado|leve\s*\d|a\s*partir|acima\s*de|\d+\s*(?:un\w*\s*)?ou\s*(?:mais|\+)|\d+\s*por\b/i;
const CLUB = /clube|fidelidade|s[óo]cio|cart[ãa]o|\bapp\b/i;
const MIN_QUANTITY = /(?:leve|partir\s*de|acima\s*de)\s*(\d{1,2})|(\d{1,2})\s*(?:un\w*\s*)?ou\s*(?:mais|\+)/i;
const BUNDLE = /(\d{1,2})\s*(?:un\w*\s*)?por\s*$/i;
const NOT_NAME = /atacado|varejo|leve\s*\d|a\s*partir|acima de|clube|fidelidade|oferta|promo[çc]|economi|pre[çc]o|cada\b|validade|v[áa]lido|c[óo]d\b|c[óo]digo|^\s*(?:de|por|un|und|unid|unidade|kg|o kg|r\$)\b\s*[:.]?\s*$/i;
const MEASURE = /\d+(?:[.,]\d+)?\s*(?:kg|g|gr|ml|l|lt)\b/i;
const ONLY_MEASURE = new RegExp(`^\\s*(?:${MEASURE.source}|kg)\\s*$`, 'i');

function joinSplitCents(lines: string[]): string[] {
  const joined: string[] = [];
  for (const line of lines) {
    const previous = joined.at(-1) ?? '';
    const cents = /^[,.]\s?\d{2}(?!\d)/.test(line) && /\d$/.test(previous);
    const raised = /^\d{2}$/.test(line) && /R\s?[$S]\s*\d{1,4}$/i.test(previous);
    if (cents) joined[joined.length - 1] = previous + line;
    else if (raised) joined[joined.length - 1] = `${previous},${line}`;
    else joined.push(line);
  }
  return joined.map((line) => line.replace(/(R\s?[$S]\s*\d{1,4}) +(\d{2})(?![\d,.]|\s*(?:kg|g|ml|l)\b)/gi, '$1,$2'));
}

function isMeasure(match: RegExpMatchArray, after: string): boolean {
  return !match[1] && /^\s?(?:kg|g|gr|ml|l|lt)\b/i.test(after);
}

function priceMatches(line: string): RegExpMatchArray[] {
  return [...line.matchAll(MONEY)].filter(
    (match) => !isMeasure(match, line.slice(match.index! + match[0].length)),
  );
}

function perUnit(before: string, after: string): Found['per'] {
  if (/^\s*(?:\/|por\s|o\s)\s*100\s*g/i.test(after) || /100\s*g\s*:?\s*$/i.test(before)) return '100g';
  if (/^\s*(?:\/|por\s|o\s)\s*(?:kg|quilo)/i.test(after)) return 'kg';
  return /(?:\/|por\s|do\s|o\s)\s*(?:kg|quilo)\s*[:=]?\s*$/i.test(before) ? 'kg' : null;
}

function toPrice(match: RegExpMatchArray, before: string, after: string): Found {
  const context = `${before} ${after}`;
  const cents = Number(match[2].replace(/\./g, '')) * 100 + Number(match[3]);
  const bundle = Number(BUNDLE.exec(before)?.[1] ?? 0);
  const minimum = MIN_QUANTITY.exec(context);
  const kind = CLUB.test(context) ? 'club' : WHOLESALE.test(context) || bundle > 1 ? 'wholesale' : 'unit';
  const quantity = bundle > 1 ? bundle : Number(minimum?.[1] ?? minimum?.[2] ?? 0);

  return {
    kind,
    cents: bundle > 1 ? Math.round(cents / bundle) : cents,
    minQuantity: kind === 'wholesale' && quantity > 1 ? quantity : null,
    per: perUnit(before, after),
    old: /\bde\s*:?\s*(?:r\s?\$)?$/i.test(before.trim()) && !/partir/i.test(before),
  };
}

function findPrices(lines: string[]): Found[] {
  const found: Found[] = [];
  let header = '';
  for (const line of lines) {
    const matches = priceMatches(line);
    if (!matches.length) {
      header = `${header} ${line}`.slice(-60);
      continue;
    }
    let start = 0;
    matches.forEach((match, index) => {
      const end = match.index! + match[0].length;
      const before = `${index ? '' : header} ${line.slice(start, match.index)}`;
      const last = index === matches.length - 1;
      const after = last ? line.slice(end) : line.slice(end, matches[index + 1].index).split(/[·|;]/)[0];
      const trailing = last || /^\s*(?:\/|por\s|o\s)/i.test(after);
      found.push(toPrice(match, before, trailing ? after : ''));
      start = trailing && !last ? end + after.length : end;
    });
    header = '';
  }
  return found.filter((price) => price.cents > 0);
}

function selectPrices(found: Found[], packaged: boolean): { unit: Label['unit']; prices: LabelPrice[] } {
  const current = found.some((price) => !price.old) ? found.filter((price) => !price.old) : found;
  const direct = current.filter((price) => price.per === null);
  const perKg = current.filter((price) => price.per === 'kg');
  const byWeight = perKg.length > 0 && !packaged;
  const chosen = byWeight ? perKg : direct.length ? direct : current;

  const unique = new Map(
    chosen.map(({ kind, cents, minQuantity }) => [`${kind}|${cents}`, { kind, cents, minQuantity }]),
  );
  return { unit: byWeight ? 'kg' : 'un', prices: [...unique.values()] };
}

function isNameLine(line: string): boolean {
  const text = line.replace(MONEY, ' ');
  const letters = text.match(/[A-Za-zÀ-ú]/g)?.length ?? 0;
  const digits = text.match(/\d/g)?.length ?? 0;
  return letters >= 3 && letters > digits && !NOT_NAME.test(line) && !priceMatches(line).length;
}

function nameGroups(lines: string[]): string[] {
  const groups: string[] = [];
  let open = false;
  for (const line of lines) {
    const fits: boolean = isNameLine(line) || (open && ONLY_MEASURE.test(line));
    if (fits && open) groups[groups.length - 1] += ` ${line}`;
    else if (fits) groups.push(line);
    open = fits;
  }
  return groups;
}

function tidy(name: string): string {
  const text = name.replace(/\s+/g, ' ').trim();
  const cased = text === text.toUpperCase() ? text.toLowerCase() : text;
  const spaced = cased.replace(/(\d)\s*(kg|g|ml|l)\b/gi, (_, digit: string, unit: string) => {
    const lower = unit.toLowerCase();
    return `${digit} ${lower === 'l' ? 'L' : lower === 'ml' ? 'mL' : lower}`;
  });
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function findName(lines: string[]): string | null {
  const score = (name: string) => (MEASURE.test(name) ? 1000 : 0) + name.length;
  const [best] = nameGroups(lines).sort((a, b) => score(b) - score(a));
  return best ? tidy(best) : null;
}

export function parseLabel(blocks: string[]): Label {
  const lines = joinSplitCents(
    blocks
      .flatMap((block) => block.split('\n'))
      .map((line) => line.replace(/\u00a0/g, ' ').trim().slice(0, MAX_LINE))
      .filter(Boolean)
      .slice(0, MAX_LINES),
  );
  const found = findPrices(lines);
  const name = findName(lines);
  const soldByWeight = !!name && /\bkg$/i.test(name) && !MEASURE.test(name);
  const { unit, prices } = selectPrices(found, !!name && MEASURE.test(name));

  return {
    name: name && soldByWeight ? name.replace(/\s*\bkg$/i, '') : name,
    unit: soldByWeight ? 'kg' : unit,
    prices,
  };
}
