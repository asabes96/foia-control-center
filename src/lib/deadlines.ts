import { getJurisdiction } from '../data/jurisdictions';

function addBusinessDays(start: Date, days: number): Date {
  const result = new Date(start);
  let added = 0;
  while (added < days) {
    result.setDate(result.getDate() + 1);
    const dow = result.getDay();
    if (dow !== 0 && dow !== 6) added++;
  }
  return result;
}

function addCalendarDays(start: Date, days: number): Date {
  const result = new Date(start);
  result.setDate(result.getDate() + days);
  return result;
}

function parseDeadlineDays(deadline: string): { days: number; type: 'business' | 'calendar' } | null {
  if (/no specific deadline|reasonable time|prompt/i.test(deadline)) return null;

  const businessMatches = [...deadline.matchAll(/(\d+)\s*(?:business|working)\s*days?/gi)];
  const calendarMatches = [...deadline.matchAll(/(\d+)\s*calendar\s*days?/gi)];

  if (businessMatches.length > 0) {
    const days = Math.max(...businessMatches.map((m) => parseInt(m[1], 10)));
    return { days, type: 'business' };
  }

  if (calendarMatches.length > 0) {
    const days = Math.max(...calendarMatches.map((m) => parseInt(m[1], 10)));
    return { days, type: 'calendar' };
  }

  const generic = deadline.match(/(\d+)\s*days?/i);
  if (generic) {
    return { days: parseInt(generic[1], 10), type: 'business' };
  }

  return null;
}

export function calculateResponseDue(sentAt: string, jurisdictionValue: string): string | null {
  const j = getJurisdiction(jurisdictionValue);
  if (!j) return null;

  const parsed = parseDeadlineDays(j.deadline);
  if (!parsed) return null;

  const start = new Date(sentAt);
  const due =
    parsed.type === 'business'
      ? addBusinessDays(start, parsed.days)
      : addCalendarDays(start, parsed.days);

  return due.toISOString().slice(0, 10);
}

export function daysUntilDue(responseDue: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(responseDue + 'T00:00:00');
  return Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatDueLabel(responseDue: string): string {
  const diff = daysUntilDue(responseDue);
  if (diff < 0) return `${Math.abs(diff)} day${Math.abs(diff) === 1 ? '' : 's'} overdue`;
  if (diff === 0) return 'Due today';
  if (diff === 1) return 'Due tomorrow';
  return `${diff} days left`;
}
