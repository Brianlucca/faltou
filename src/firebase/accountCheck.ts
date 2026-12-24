const VALID_MS = 10 * 60_000;

let checked: { uid: string; at: number } | null = null;
let generation = 0;

export function expireAccountCheck(): void {
  checked = null;
  generation += 1;
}

export function checkedRecently(uid: string): boolean {
  return checked?.uid === uid && Date.now() - checked.at < VALID_MS;
}

export function startAccountCheck(uid: string): () => void {
  const started = generation;
  return () => {
    if (started === generation) checked = { uid, at: Date.now() };
  };
}

export function isAuthError(error: unknown): boolean {
  const code = (error as { code?: string } | undefined)?.code ?? '';
  if (code === 'auth/network-request-failed') return false;
  return code === 'permission-denied' || code === 'unauthenticated' || code.startsWith('auth/');
}
