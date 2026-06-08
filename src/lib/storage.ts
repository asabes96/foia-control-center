import type { FoiaRequest, Reporter } from '../types';

const REQUESTS_KEY = 'foiaRequests';
const REPORTER_KEY = 'reporterProfile';
const LEGACY_REPORTER_KEY = 'foiaReporter';
const API_KEY_STORAGE = 'anthropicApiKey';

export function loadRequests(): FoiaRequest[] {
  try {
    const raw = localStorage.getItem(REQUESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as FoiaRequest[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRequests(requests: FoiaRequest[]): void {
  localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
}

export function loadReporter(): Reporter | null {
  try {
    const raw = localStorage.getItem(REPORTER_KEY);
    if (raw) return JSON.parse(raw) as Reporter;

    const legacy = localStorage.getItem(LEGACY_REPORTER_KEY);
    if (!legacy) return null;

    const reporter = JSON.parse(legacy) as Reporter;
    localStorage.setItem(REPORTER_KEY, legacy);
    localStorage.removeItem(LEGACY_REPORTER_KEY);
    return reporter;
  } catch {
    return null;
  }
}

export function saveReporter(reporter: Reporter): void {
  localStorage.setItem(REPORTER_KEY, JSON.stringify(reporter));
  localStorage.removeItem(LEGACY_REPORTER_KEY);
}

export function loadApiKey(): string {
  const stored = localStorage.getItem(API_KEY_STORAGE);
  if (stored?.trim()) return stored.trim();
  const envKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
  return typeof envKey === 'string' ? envKey.trim() : '';
}

export function saveApiKey(apiKey: string): void {
  const trimmed = apiKey.trim();
  if (trimmed) {
    localStorage.setItem(API_KEY_STORAGE, trimmed);
  } else {
    localStorage.removeItem(API_KEY_STORAGE);
  }
}

export function hasApiKey(): boolean {
  return loadApiKey().length > 0;
}

export function createRequest(): FoiaRequest {
  return {
    id: crypto.randomUUID(),
    agency: '',
    jurisdiction: 'federal',
    email: '',
    dateRange: '',
    prompt: '',
    letter: '',
    status: 'draft',
    createdAt: new Date().toISOString(),
  };
}

export function formatRequestDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function truncate(text: string, max = 80): string {
  const t = text.trim();
  if (t.length <= max) return t || 'No description yet';
  return t.slice(0, max).trimEnd() + '…';
}
