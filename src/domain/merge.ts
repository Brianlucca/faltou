import { allPurchases, isFinished, purchasesOf, setFinished } from './data';
import type { Data, MonthKey, Purchase } from './types';

function localFirst<T extends object>(local?: T, remote?: T): T | undefined {
  // O primeiro espalhamento só mantém a ordem das chaves locais.
  const joined = { ...local, ...remote, ...local } as T;
  return Object.keys(joined).length ? joined : undefined;
}

function highest(local: Data['lastNumber'], remote: Data['lastNumber']): Data['lastNumber'] {
  const joined = { ...local };
  for (const [month, number] of Object.entries(remote ?? {}) as [MonthKey, number][]) {
    joined[month] = Math.max(number, joined[month] ?? 0);
  }
  return Object.keys(joined).length ? joined : undefined;
}

/** Vence o registro mais recente; no empate, o do aparelho. */
function latest<T extends { at: number }>(local?: T, remote?: T): T | undefined {
  return remote && remote.at > (local?.at ?? -1) ? remote : local;
}

/** Chegou item em compra que este aparelho tinha fechado: reabre, para ele não entrar escondido. */
function joinPurchase(data: Data, remote: Purchase, incoming: Purchase['items'], now: number): Data {
  const local = data.purchases[remote.id]!;
  const finished = latest(local.finished, remote.finished);
  const budget = latest(local.budget, remote.budget);
  const paid = latest(local.paid, remote.paid);
  const joined: Purchase = {
    ...local,
    ...(local.name === undefined && remote.name !== undefined && { name: remote.name }),
    ...(finished && { finished }),
    ...(budget && { budget }),
    ...(paid && { paid }),
    items: incoming.length ? [...local.items, ...incoming] : local.items,
  };
  const next = { ...data, purchases: { ...data.purchases, [remote.id]: joined } };
  const hidden = incoming.length > 0 && isFinished(local) && finished === local.finished;
  return hidden ? setFinished(next, remote.id, false, now) : next;
}

function arrive(data: Data, purchase: Purchase): Data {
  const taken = purchasesOf(data, purchase.month).map((other) => other.number);
  const number = taken.includes(purchase.number) ? Math.max(...taken) + 1 : purchase.number;
  const last = Math.max(number, data.lastNumber?.[purchase.month] ?? 0);
  return {
    ...data,
    purchases: { ...data.purchases, [purchase.id]: { ...purchase, number } },
    lastNumber: { ...data.lastNumber, [purchase.month]: last },
  };
}

/** Tira o que foi excluído em algum aparelho; compra excluída com item novo fica só com ele. */
function withoutDeleted(data: Data, removed: Set<string>): Data {
  const purchases: Data['purchases'] = {};
  for (const purchase of allPurchases(data)) {
    const items = purchase.items.filter((item) => !removed.has(item.id));
    if (items.length || !removed.has(purchase.id)) purchases[purchase.id] = { ...purchase, items };
  }
  return { ...data, purchases };
}

/**
 * Exclusão vale em todo aparelho. No resto o aparelho vence: da nuvem só entra o que ele não tem.
 * "Este mês não" da nuvem só vale para mês sem registro local.
 * Exceção: finalizar, reabrir, orçamento e valor pago, em que vence o mais recente.
 */
export function mergeData(local: Data, remote: Data, now = Date.now()): Data {
  const removed = new Set([...(local.removed ?? []), ...(remote.removed ?? [])]);
  let merged = withoutDeleted(local, removed);
  const localIds = new Set(allPurchases(merged).flatMap((purchase) => purchase.items.map((item) => item.id)));

  for (const purchase of allPurchases(remote)) {
    const incoming = purchase.items.filter((item) => !localIds.has(item.id) && !removed.has(item.id));
    if (merged.purchases[purchase.id]) {
      merged = joinPurchase(merged, purchase, incoming, now);
      continue;
    }
    const gone = !incoming.length && (purchase.items.length > 0 || removed.has(purchase.id));
    if (!gone) merged = arrive(merged, { ...purchase, items: incoming });
  }

  const dismissed = localFirst(local.dismissed, remote.dismissed);
  if (dismissed) merged.dismissed = dismissed;

  const lastNumber = highest(merged.lastNumber, remote.lastNumber);
  if (lastNumber) merged.lastNumber = lastNumber;

  const stillGone = [...removed].filter((id) => !merged.purchases[id]);
  if (stillGone.length || local.removed) merged.removed = stillGone;

  return merged;
}
