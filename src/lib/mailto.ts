/** Browsers often fail mailto links above ~2000 characters. */
export const MAILTO_SAFE_LENGTH = 2000;

export interface MailtoParams {
  to: string;
  subject: string;
  body: string;
}

export function buildMailtoUrl({ to, subject, body }: MailtoParams): string {
  const recipient = encodeURIComponent(to.trim());
  const parts: string[] = [];
  // Use encodeURIComponent (%20) — not URLSearchParams (+), which Apple Mail
  // leaves literal in subject/body.
  if (subject) parts.push(`subject=${encodeURIComponent(subject)}`);
  if (body) parts.push(`body=${encodeURIComponent(body)}`);
  const qs = parts.join('&');
  return qs ? `mailto:${recipient}?${qs}` : `mailto:${recipient}`;
}

export function buildRequestMailto(agency: string, agencyEmail: string, letter: string): string {
  const subject = `Public Records Request — ${agency || 'Records Request'}`;
  return buildMailtoUrl({
    to: agencyEmail,
    subject,
    body: letter,
  });
}

export function isMailtoTooLong(url: string): boolean {
  return url.length > MAILTO_SAFE_LENGTH;
}
