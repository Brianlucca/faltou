import { collection, doc, onSnapshot, type Firestore } from 'firebase/firestore';

import { same } from '../domain/same';
import { expireAccountCheck, isAuthError } from './accountCheck';

const WAIT_MS = 5000;
const RETRY_MS = 30_000;
const MAX_RETRY_MS = 600_000;

export type CloudCopy = {
  user: unknown;
  months: Map<string, unknown>;
};

type Metadata = { fromCache: boolean; hasPendingWrites: boolean };

type Live = {
  uid: string;
  dead?: boolean;
  user?: { data: unknown };
  months?: Map<string, unknown>;
  waiting: (() => void)[];
};

let live: Live | null = null;

const settled = ({ fromCache, hasPendingWrites }: Metadata) => !fromCache && !hasPendingWrites;

function ready(current: Live): CloudCopy | null {
  if (!current.user || !current.months) return null;
  return { user: current.user.data, months: new Map(current.months) };
}

function release(current: Live): void {
  current.waiting.splice(0).forEach((resume) => resume());
}

function listen(db: Firestore, uid: string, onChange: () => void, onDeath: () => void): () => void {
  const current: Live = { uid, waiting: [] };
  live = current;
  const options = { includeMetadataChanges: true };
  const changed = () => {
    if (!ready(current)) return;
    release(current);
    onChange();
  };
  const failed = (error: unknown) => {
    if (isAuthError(error)) expireAccountCheck();
    if (current.dead) return;
    current.dead = true;
    current.user = undefined;
    current.months = undefined;
    release(current);
    onDeath();
  };

  const stopUser = onSnapshot(
    doc(db, 'users', uid),
    options,
    (snapshot) => {
      if (snapshot.metadata.fromCache) current.user = undefined;
      if (!settled(snapshot.metadata)) return;
      const next = { data: snapshot.data() };
      const news = !current.user || !same(current.user.data, next.data);
      current.user = next;
      if (news && next.data === undefined) expireAccountCheck();
      if (news) changed();
    },
    failed,
  );
  const stopMonths = onSnapshot(
    collection(db, 'users', uid, 'months'),
    options,
    (snapshot) => {
      if (snapshot.metadata.fromCache) current.months = undefined;
      if (!settled(snapshot.metadata)) return;
      const next = new Map(snapshot.docs.map((month) => [month.id, month.data() as unknown]));
      const news = !current.months || !same(Object.fromEntries(current.months), Object.fromEntries(next));
      current.months = next;
      if (news) changed();
    },
    failed,
  );

  return () => {
    stopUser();
    stopMonths();
    release(current);
    if (live === current) live = null;
  };
}

export function watchCloud(db: Firestore, uid: string, onChange: () => void): () => void {
  let delay = RETRY_MS;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stop: () => void = () => undefined;
  const start = () => {
    stop = listen(
      db,
      uid,
      () => {
        delay = RETRY_MS;
        onChange();
      },
      () => {
        timer = setTimeout(() => {
          stop();
          start();
        }, delay);
        delay = Math.min(delay * 2, MAX_RETRY_MS);
      },
    );
  };
  start();
  return () => {
    clearTimeout(timer);
    stop();
  };
}

export async function liveCopy(uid: string): Promise<CloudCopy | null> {
  const current = live;
  if (current?.uid !== uid || current.dead) return null;
  if (!ready(current)) {
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, WAIT_MS);
      current.waiting.push(() => {
        clearTimeout(timer);
        resolve();
      });
    });
  }
  return ready(current);
}

export function cached(uid: string, month: string): unknown {
  return live?.uid === uid ? live.months?.get(month) : undefined;
}

export function remember(uid: string, month: string | null, data: unknown, previous: unknown): void {
  if (live?.uid !== uid) return;
  if (month === null) {
    if (live.user && same(live.user.data, previous)) live.user = { data };
    return;
  }
  if (!live.months || !same(live.months.get(month), previous)) return;
  if (data === undefined) live.months.delete(month);
  else live.months.set(month, data);
}
