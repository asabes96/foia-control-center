import { getJurisdiction } from '../data/jurisdictions';
import type { FoiaRequest, Reporter } from '../types';

const SYSTEM_PROMPT =
  'You are a precise, formal public records attorney drafting FOIA/public records requests on behalf of a journalist. Use the correct statutory citation for the jurisdiction specified. Use standard formal FOIA letter format (header, salutation, request paragraphs, fee waiver paragraph citing journalistic status, closing). Do not include placeholder brackets — fill in all provided information. Output ONLY the letter text, nothing else.';

const API_URL = import.meta.env.DEV
  ? '/v1/messages'
  : 'https://api.anthropic.com/v1/messages';

const MODEL = 'claude-sonnet-4-20250514';

function buildUserPrompt(request: FoiaRequest, reporter: Reporter): string {
  const j = getJurisdiction(request.jurisdiction);
  const statute = j?.statute ?? 'Freedom of Information Act (5 U.S.C. § 552)';
  const deadline = j?.deadline ?? '20 business days';

  return `Draft a formal public records request letter with these details:

Reporter: ${reporter.name}, ${reporter.title}, ${reporter.outlet}
Reporter Email: ${reporter.email}
Agency: ${request.agency || 'the agency'}
Agency Email: ${request.email || 'not provided'}
Jurisdiction/Statute: ${statute}
Statutory response deadline: ${deadline}
Date range of records sought: ${request.dateRange || 'not specified'}

What the reporter is looking for (plain language):
"${request.prompt}"

Write the complete, formal public records request letter ready to send.`;
}

export async function generateLetter(
  request: FoiaRequest,
  reporter: Reporter,
): Promise<string> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: buildUserPrompt(request, reporter) }],
    }),
  });

  const data = (await response.json()) as {
    content?: { type: string; text?: string }[];
    error?: { message?: string };
  };

  if (!response.ok) {
    const msg = data.error?.message ?? `Request failed (${response.status})`;
    throw new Error(msg);
  }

  const text = data.content?.find((b) => b.type === 'text')?.text?.trim();
  if (!text) {
    throw new Error('No letter text returned from API');
  }

  return text;
}
