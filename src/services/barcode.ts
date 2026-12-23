import AsyncStorage from '@react-native-async-storage/async-storage';

import { getCloud } from './cloud';

export const BARCODES_KEY = 'faltou:barcodes';

const API = 'https://world.openfoodfacts.org/api/v2/product';
const TIMEOUT_MS = 5000;

type Names = Record<string, string>;

let writes: Promise<unknown> = Promise.resolve();

function isBarcode(code: string): boolean {
  return /^\d{8,14}$/.test(code);
}

async function readNames(): Promise<Names> {
  try {
    const value: unknown = JSON.parse((await AsyncStorage.getItem(BARCODES_KEY)) ?? '{}');
    return typeof value === 'object' && value !== null ? (value as Names) : {};
  } catch {
    return {};
  }
}

async function fetchWithTimeout(url: string, headers?: Record<string, string>): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { headers, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function toName(value: unknown): string | null {
  return typeof value === 'string' ? value.trim() || null : null;
}

/** `undefined` quando a API própria não está disponível: cabe consultar a base pública. */
async function fetchFromApi(code: string): Promise<string | null | undefined> {
  const base = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
  if (!base) return undefined;
  try {
    const token = await getCloud()?.idToken();
    if (!token) return undefined;
    const response = await fetchWithTimeout(`${base}/v1/barcode/${code}`, { Authorization: `Bearer ${token}` });
    if (response.status === 404) return null;
    return response.ok ? toName((await response.json()).name) : undefined;
  } catch {
    return undefined;
  }
}

async function fetchFromPublicBase(code: string): Promise<string | null> {
  try {
    const response = await fetchWithTimeout(`${API}/${code}.json?fields=product_name,product_name_pt`);
    if (!response.ok) return null;
    const { product } = await response.json();
    return toName(product?.product_name_pt || product?.product_name);
  } catch {
    return null;
  }
}

async function fetchName(code: string): Promise<string | null> {
  const fromApi = await fetchFromApi(code);
  return fromApi === undefined ? fetchFromPublicBase(code) : fromApi;
}

export async function lookupBarcode(code: string): Promise<{ name: string } | null> {
  if (!isBarcode(code)) return null;
  const remembered = (await readNames())[code];
  const name = typeof remembered === 'string' ? remembered : await fetchName(code);
  return name ? { name } : null;
}

export function rememberBarcode(code: string, name: string): Promise<void> {
  const clean = name.trim();
  if (!isBarcode(code) || !clean) return Promise.resolve();
  const result = writes.then(async () => {
    const names = { ...(await readNames()), [code]: clean };
    await AsyncStorage.setItem(BARCODES_KEY, JSON.stringify(names));
  });
  writes = result.catch(() => undefined);
  return result;
}
