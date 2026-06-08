import { getJurisdiction } from '../data/jurisdictions';
import type { FoiaRequest, Reporter } from '../types';

function formatToday(): string {
  return new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function buildDemoLetter(request: FoiaRequest, reporter: Reporter): string {
  const j = getJurisdiction(request.jurisdiction);
  const statute = j?.statute ?? 'Freedom of Information Act (5 U.S.C. § 552)';
  const deadline = j?.deadline ?? '20 business days';
  const agency = request.agency || '[Agency Name]';
  const dateRange = request.dateRange || '[date range]';
  const today = formatToday();

  return `${today}

${agency}
${request.email ? `Email: ${request.email}` : ''}

RE: Public Records Request

Dear Public Records Officer:

Pursuant to the ${statute}, I am submitting this request on behalf of ${reporter.outlet} for access to public records.

I request copies of the following records:

${request.prompt}

These records should cover the period: ${dateRange}.

Please provide responsive records in electronic format where available. Under applicable law, agencies must respond within ${deadline}.

Fee Waiver Request

I request a waiver of all fees associated with processing this request. I am a journalist with ${reporter.outlet}, and the disclosure of these records is in the public interest and will contribute significantly to public understanding of government operations. This request is not made for a commercial purpose.

If you anticipate that fees will exceed $25, please contact me before processing this request.

Please direct any questions regarding this request to me at ${reporter.email}.

Thank you for your prompt attention to this matter.

Sincerely,

${reporter.name}
${reporter.title}
${reporter.outlet}
${reporter.email}`;
}
