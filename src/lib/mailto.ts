/** Browsers often fail mailto links above ~2000 characters. */
export const MAILTO_SAFE_LENGTH = 2000;

export interface MailtoParams {
  to: string;
  subject: string;
  body: string;
}

export function buildMailtoUrl({ to, subject, body }: MailtoParams): string {
  const params = new URLSearchParams();
  if (subject) params.set('subject', subject);
  if (body) params.set('body', body);
  const qs = params.toString();
  const recipient = encodeURIComponent(to.trim());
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
