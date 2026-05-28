import { formatRequestDate, truncate } from '../lib/storage';
import type { FoiaRequest, RequestStatus } from '../types';

const STATUS_LABELS: Record<RequestStatus, string> = {
  draft: 'DRAFT',
  sent: 'SENT',
  pending: 'PENDING',
  received: 'RECEIVED',
};

export interface RequestLogCallbacks {
  onSelect: (id: string) => void;
  onNew: () => void;
}

export class RequestLog {
  private readonly listEl: HTMLElement;
  private readonly emptyEl: HTMLElement;

  constructor(
    private readonly root: HTMLElement,
    private callbacks: RequestLogCallbacks,
  ) {
    this.listEl = root.querySelector('.request-list')!;
    this.emptyEl = root.querySelector('.request-list-empty')!;
    root.querySelector('.btn-new-request')!.addEventListener('click', () => callbacks.onNew());
  }

  render(requests: FoiaRequest[], activeId: string | null): void {
    const sorted = [...requests].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    this.emptyEl.hidden = sorted.length > 0;
    this.listEl.innerHTML = '';

    for (const r of sorted) {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'request-item' + (r.id === activeId ? ' request-item--active' : '');
      item.innerHTML = `
        <div class="request-item-header">
          <span class="request-item-agency">${escapeHtml(r.agency || 'Untitled')}</span>
          <span class="badge badge--${r.status}">${STATUS_LABELS[r.status]}</span>
        </div>
        <p class="request-item-preview">${escapeHtml(truncate(r.prompt))}</p>
        <time class="request-item-date" datetime="${r.createdAt}">${formatRequestDate(r.createdAt)}</time>
      `;
      item.addEventListener('click', () => this.callbacks.onSelect(r.id));
      this.listEl.appendChild(item);
    }
  }
}

function escapeHtml(s: string): string {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}
