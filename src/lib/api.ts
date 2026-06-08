import { getJurisdiction } from '../data/jurisdictions';
import { buildDemoLetter } from './demoLetter';
import type { FoiaRequest, Reporter } from '../types';

const SYSTEM_PROMPT =
  'You are a formal public records attorney drafting FOIA requests for a journalist. Use the correct statutory citation and response deadline for the jurisdiction. Include a fee waiver citing news media status. Use standard FOIA letter format. Output only the letter text, no commentary.';

const API_URL = import.meta.env.DEV
  ? '/v1/messages'
  : 'https://api.anthropic.com/v1/messages';

const MODEL = 'claude-sonnet-4-20250514';
const ANTHROPIC_VERSION = '2023-06-01';

export type GenerateMode = 'demo' | 'live';

export interface GenerateResult {
  letter: string;
  mode: GenerateMode;
}

function formatToday(): string {
  return new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function buildUserPrompt(request: FoiaRequest, reporter: Reporter): string {
  const j = getJurisdiction(request.jurisdiction);
  const statute = j?.statute ?? 'Freedom of Information Act (5 U.S.C. § 552)';
  const deadline = j?.deadline ?? '20 business days';

  return `Draft a formal public records request letter with these details:

Today's date: ${formatToday()}
Reporter name: ${reporter.name}
Reporter title: ${reporter.title}
Reporter outlet/publication: ${reporter.outlet}
Reporter email: ${reporter.email}
Agency name: ${request.agency || 'the agency'}
Agency email: ${request.email || 'not provided'}
Jurisdiction statute: ${statute}
Statutory response deadline: ${deadline}
Date range of records sought: ${request.dateRange || 'not specified'}

Plain-language description of records sought:
"${request.prompt}"

Write the complete, formal public records request letter ready to send.`;
}

async function generateLiveLetter(
  request: FoiaRequest,
  reporter: Reporter,
  apiKey: string,
): Promise<string> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': ANTHROPIC_VERSION,
      'anthropic-dangerous-direct-browser-access': 'true',
    },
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

export async function generateLetter(
  request: FoiaRequest,
  reporter: Reporter,
  apiKey: string,
): Promise<GenerateResult> {
  if (!apiKey.trim()) {
    return {
      letter: buildDemoLetter(request, reporter),
      mode: 'demo',
    };
  }

  const letter = await generateLiveLetter(request, reporter, apiKey.trim());
  return { letter, mode: 'live' };
}
