import type { Reporter } from '../types';

export interface SettingsSavePayload {
  reporter: Reporter;
  apiKey: string;
}

export function showReporterModal(
  existing: Reporter | null,
  existingApiKey: string,
  onSave: (payload: SettingsSavePayload) => void,
  isFirstSetup = false,
): void {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'reporter-modal-title');

  const title = isFirstSetup ? 'Set up your reporter profile' : 'Settings';
  const desc = isFirstSetup
    ? 'This information is included in every generated FOIA letter as the signatory and fee waiver claimant.'
    : 'Manage your reporter profile and API integration.';

  overlay.innerHTML = `
    <div class="modal">
      <h2 id="reporter-modal-title" class="modal-title">${title}</h2>
      <p class="modal-desc">${desc}</p>
      <form class="modal-form" id="reporterForm">
        <fieldset class="modal-fieldset">
          <legend class="modal-legend">Reporter profile</legend>
          <label class="field">
            <span class="field-label">Full Name</span>
            <input type="text" name="name" required placeholder="Jane Smith" value="${escapeAttr(existing?.name ?? '')}" />
          </label>
          <label class="field">
            <span class="field-label">Title</span>
            <input type="text" name="title" required placeholder="Investigative Reporter" value="${escapeAttr(existing?.title ?? '')}" />
          </label>
          <label class="field">
            <span class="field-label">Outlet/Publication</span>
            <input type="text" name="outlet" required placeholder="News Organization" value="${escapeAttr(existing?.outlet ?? '')}" />
          </label>
          <label class="field">
            <span class="field-label">Email</span>
            <input type="email" name="email" required placeholder="reporter@news.com" value="${escapeAttr(existing?.email ?? '')}" />
          </label>
        </fieldset>
        <fieldset class="modal-fieldset">
          <legend class="modal-legend">Anthropic API key</legend>
          <label class="field">
            <span class="field-label">API key (optional)</span>
            <input
              type="password"
              name="apiKey"
              placeholder="sk-ant-…"
              value="${escapeAttr(existingApiKey)}"
              autocomplete="off"
            />
          </label>
          <p class="modal-hint">Leave blank to use demo letter generation for testing. Add your key when ready for live AI-generated letters.</p>
        </fieldset>
        <button type="submit" class="btn btn-primary btn-full">Save</button>
      </form>
    </div>
  `;

  document.body.appendChild(overlay);

  if (!isFirstSetup) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.remove();
    });
  }

  const form = overlay.querySelector('#reporterForm') as HTMLFormElement;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const reporter: Reporter = {
      name: String(fd.get('name') ?? '').trim(),
      title: String(fd.get('title') ?? '').trim(),
      outlet: String(fd.get('outlet') ?? '').trim(),
      email: String(fd.get('email') ?? '').trim(),
    };
    onSave({
      reporter,
      apiKey: String(fd.get('apiKey') ?? '').trim(),
    });
    overlay.remove();
  });
}

function escapeAttr(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}
