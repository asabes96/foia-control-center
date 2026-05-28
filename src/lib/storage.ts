import type { FoiaRequest, Reporter } from '../types';

const REQUESTS_KEY = 'foiaRequests';
const REPORTER_KEY = 'foiaReporter';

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
    if (!raw) return null;
    return JSON.parse(raw) as Reporter;
  } catch {
    return null;
  }
}

export function saveReporter(reporter: Reporter): void {
  localStorage.setItem(REPORTER_KEY, JSON.stringify(reporter));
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
