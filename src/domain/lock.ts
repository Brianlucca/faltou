const GRACE_MS = 60_000;
const EXCUSED_GRACE_MS = 5 * 60_000;
const EXCUSE_VALID_MS = 5000;

export type Absence = { since: number; excused: boolean };

/** `excusedAt`: quando o próprio app avisou que ia abrir outra tela do aparelho. */
export function startAbsence(now: number, excusedAt: number | null): Absence {
  return { since: now, excused: excusedAt !== null && now - excusedAt < EXCUSE_VALID_MS };
}

export function shouldLock({ since, excused }: Absence, now: number): boolean {
  return now - since >= (excused ? EXCUSED_GRACE_MS : GRACE_MS);
}
