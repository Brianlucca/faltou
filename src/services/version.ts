import Constants from 'expo-constants';
import { Directory, File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState, Linking, Platform } from 'react-native';

import { fromGithub, hasRelease, percent, readUpdate, releaseUrl, type Update } from '../domain/version';
import { excuseNextLeave } from './appLock';

export type { Update };

export type Install =
  | { status: 'idle' | 'ready' | 'failed' }
  | { status: 'downloading'; percent: number | null };

const TIMEOUT_MS = 60_000;
export const RECHECK_MS = 5 * 60_000;
const LATEST_RELEASE = 'https://api.github.com/repos/Brianlucca/faltou/releases/latest';
const APK_TYPE = 'application/vnd.android.package-archive';
const GRANT_READ = 1;

let install: Install = { status: 'idle' };
let apk: { version: string; file: File } | null = null;
let found: Update | null = null;
let checkedAt: number | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

function publish(next: Install): void {
  install = next;
  notify();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function current(): Install {
  return install;
}

export function useInstall(): Install {
  return useSyncExternalStore(subscribe, current);
}

async function getJson(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    return response.ok ? await response.json() : undefined;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

async function latestRelease(): Promise<unknown> {
  const base = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
  const answer = base ? await getJson(`${base}/v1/version`) : undefined;
  return hasRelease(answer) ? answer : fromGithub(await getJson(LATEST_RELEASE));
}

function downloads(): Directory {
  return new Directory(Paths.cache, 'updates');
}

function clearDownloads(): void {
  if (Platform.OS !== 'android') return;
  try {
    const folder = downloads();
    if (folder.exists) folder.delete();
    apk = null;
  } catch {
    return;
  }
}

export function currentUpdate(): Update | null {
  return found;
}

export async function refreshUpdate(now = Date.now()): Promise<void> {
  const version = Constants.expoConfig?.version;
  if (!version || (checkedAt !== null && now - checkedAt < RECHECK_MS)) return;
  checkedAt = now;
  const release = await latestRelease();
  if (!release) return;
  found = readUpdate(release, version);
  if (!found && install.status !== 'downloading') clearDownloads();
  notify();
}

export function useUpdate(): Update | null {
  useEffect(() => {
    refreshUpdate();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshUpdate();
    });
    return () => subscription.remove();
  }, []);
  return useSyncExternalStore(subscribe, currentUpdate);
}

export async function openInBrowser(update: Update): Promise<void> {
  const url = releaseUrl(update.url);
  if (!url) return;
  excuseNextLeave();
  await Linking.openURL(url);
}

async function download(url: string, version: string): Promise<File> {
  clearDownloads();
  const folder = downloads();
  folder.create({ intermediates: true, idempotent: true });
  const target = new File(folder, `faltou-${version}.apk`);
  let shown: number | null = null;
  const task = File.createDownloadTask(url, target, {
    onProgress: ({ bytesWritten, totalBytes }) => {
      const next = percent(bytesWritten, totalBytes);
      if (next === shown) return;
      shown = next;
      publish({ status: 'downloading', percent: next });
    },
  });
  const file = await task.downloadAsync();
  if (!file) throw new Error('download');
  return file;
}

async function openInstaller(file: File): Promise<void> {
  excuseNextLeave();
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: file.contentUri,
    flags: GRANT_READ,
    type: APK_TYPE,
  });
}

export async function installUpdate(update: Update): Promise<void> {
  if (Platform.OS !== 'android') return openInBrowser(update);
  const url = releaseUrl(update.url);
  if (!url || install.status === 'downloading') return;
  try {
    if (apk?.version !== update.version || !apk.file.exists) {
      publish({ status: 'downloading', percent: null });
      apk = { version: update.version, file: await download(url, update.version) };
    }
    publish({ status: 'ready' });
    if (AppState.currentState === 'active') await openInstaller(apk.file);
  } catch {
    clearDownloads();
    publish({ status: 'failed' });
  }
}
