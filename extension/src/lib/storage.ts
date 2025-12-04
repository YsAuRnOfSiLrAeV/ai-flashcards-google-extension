import browser from 'webextension-polyfill';
import type { HistoryItem, LicenseState } from './types';

const HISTORY_KEY = 'ffHistory';
const LICENSE_KEY = 'ffLicense';
const USER_KEY = 'ffUserId';

export async function getHistory(): Promise<HistoryItem[]> {
  const data = await browser.storage.local.get(HISTORY_KEY);
  return (data[HISTORY_KEY] as HistoryItem[]) ?? [];
}

export async function setHistory(items: HistoryItem[]) {
  await browser.storage.local.set({ [HISTORY_KEY]: items });
}

export async function getLicense(): Promise<LicenseState> {
  const data = await browser.storage.local.get(LICENSE_KEY);
  return (data[LICENSE_KEY] as LicenseState) ?? { tier: 'free' };
}

export async function setLicense(state: LicenseState) {
  await browser.storage.local.set({ [LICENSE_KEY]: state });
}

export async function getUserId(): Promise<string> {
  const data = await browser.storage.local.get(USER_KEY);
  if (data[USER_KEY]) {
    return data[USER_KEY] as string;
  }
  const next = crypto.randomUUID();
  await browser.storage.local.set({ [USER_KEY]: next });
  return next;
}

