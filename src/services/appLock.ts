import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { useSyncExternalStore } from 'react';

export const LOCK_KEY = 'faltou:lock';

export type BiometricState = 'ready' | 'notEnrolled' | 'unavailable';
export type AuthResult = 'ok' | 'cancelled' | 'failed' | 'unprotected';

const CANCELLED = ['user_cancel', 'system_cancel', 'app_cancel', 'user_fallback'];

let enabled = false;
let excusedAt: number | null = null;
const listeners = new Set<() => void>();

function publish(value: boolean): void {
  enabled = value;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isLockEnabled(): boolean {
  return enabled;
}

export function useLockEnabled(): boolean {
  return useSyncExternalStore(subscribe, isLockEnabled);
}

export async function loadLock(): Promise<boolean> {
  publish((await AsyncStorage.getItem(LOCK_KEY).catch(() => null)) === '1');
  return enabled;
}

export async function saveLock(value: boolean): Promise<void> {
  await AsyncStorage.setItem(LOCK_KEY, value ? '1' : '0');
  publish(value);
}

/** Avisa que o app vai abrir ajustes, navegador etc., para não bloquear logo na volta. */
export function excuseNextLeave(): void {
  excusedAt = Date.now();
}

export function takeExcuse(): number | null {
  const at = excusedAt;
  excusedAt = null;
  return at;
}

export async function biometricState(): Promise<BiometricState> {
  if (!(await LocalAuthentication.hasHardwareAsync())) return 'unavailable';
  return (await LocalAuthentication.isEnrolledAsync()) ? 'ready' : 'notEnrolled';
}

export async function authenticate(promptMessage: string, allowPassword: boolean): Promise<AuthResult> {
  const level = await LocalAuthentication.getEnrolledLevelAsync();
  if (level === LocalAuthentication.SecurityLevel.NONE) return 'unprotected';
  // A tela de senha do aparelho tira o app da frente.
  excuseNextLeave();
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    cancelLabel: 'Cancelar',
    fallbackLabel: 'Usar senha do aparelho',
    disableDeviceFallback: !allowPassword,
  });
  if (result.success) return 'ok';
  return CANCELLED.includes(result.error) ? 'cancelled' : 'failed';
}
