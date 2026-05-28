import type { Reporter } from '../types';

export type ReporterModalResult = Reporter | null;

export function showReporterModal(
  existing: Reporter | null,
  onSave: (reporter: Reporter) => void,
): void {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'reporter-modal-title');

  overlay.innerHTML = `
    <div class="modal">
      <h2 id="reporter-modal-title" class="modal-title">Your reporter profile</h2>
      <p class="modal-desc">Used in every generated FOIA letter. You can change this later from the header.</p>
      <form class="modal-form" id="reporterForm">
        <label class="field">
          <span class="field-label">Name</span>
          <input type="text" name="name" required placeholder="Jane Smith" value="${escapeAttr(existing?.name ?? '')}" />
        </label>
        <label class="field">
          <span class="field-label">Title</span>
          <input type="text" name="title" required placeholder="Investigative Reporter" value="${escapeAttr(existing?.title ?? '')}" />
        </label>
        <label class="field">
          <span class="field-label">Outlet</span>
          <input type="text" name="outlet" required placeholder="News Organization" value="${escapeAttr(existing?.outlet ?? '')}" />
        </label>
        <label class="field">
          <span class="field-label">Email</span>
          <input type="email" name="email" required placeholder="reporter@news.com" value="${escapeAttr(existing?.email ?? '')}" />
        </label>
        <button type="submit" class="btn btn-primary btn-full">Save profile</button>
      </form>
    </div>
  `;

  document.body.appendChild(overlay);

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
    onSave(reporter);
    overlay.remove();
  });
}

function escapeAttr(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}
