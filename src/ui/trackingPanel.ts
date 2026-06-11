import { daysUntilDue, formatDueLabel } from '../lib/deadlines';
import { formatRequestDate } from '../lib/storage';
import { getJurisdiction } from '../data/jurisdictions';
import type { FoiaRequest, RequestAttachment, RequestStatus } from '../types';

const STATUS_LABELS: Record<RequestStatus, string> = {
  draft: 'DRAFT',
  sent: 'SENT',
  pending: 'PENDING',
  received: 'RECEIVED',
};

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const MAX_FILES = 10;

export interface TrackingPanelCallbacks {
  onUpdate: (id: string, updates: Partial<FoiaRequest>) => void;
  onOpenRequest: (id: string) => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export class TrackingPanel {
  private expandedId: string | null = null;
  private currentRequests: FoiaRequest[] = [];

  constructor(
    private readonly root: HTMLElement,
    private callbacks: TrackingPanelCallbacks,
  ) {}

  render(requests: FoiaRequest[]): void {
    this.currentRequests = requests;

    const tracked = requests
      .filter((r) => r.status !== 'draft')
      .sort((a, b) => {
        const aDue = a.responseDue ? new Date(a.responseDue).getTime() : Infinity;
        const bDue = b.responseDue ? new Date(b.responseDue).getTime() : Infinity;
        return aDue - bDue;
      });

    if (tracked.length === 0) {
      this.root.innerHTML = `
        <div class="tracking-empty">
          <p class="tracking-empty-title">No requests to track yet</p>
          <p class="tracking-empty-desc">Mark a request as <strong>Sent</strong> in FOIA Creation to start tracking response deadlines and upload agency correspondence.</p>
        </div>
      `;
      return;
    }

    this.root.innerHTML = `
      <div class="tracking-header">
        <h2 class="tracking-title">Active requests</h2>
        <p class="tracking-subtitle">${tracked.length} request${tracked.length === 1 ? '' : 's'} — sorted by response due date</p>
      </div>
      <div class="tracking-list" role="list"></div>
    `;

    const list = this.root.querySelector('.tracking-list')!;
    for (const r of tracked) {
      list.appendChild(this.buildCard(r));
    }
  }

  private buildCard(r: FoiaRequest): HTMLElement {
    const card = document.createElement('article');
    card.className = 'tracking-card' + (r.id === this.expandedId ? ' tracking-card--expanded' : '');
    card.setAttribute('role', 'listitem');
    card.dataset.id = r.id;

    const j = getJurisdiction(r.jurisdiction);
    const dueClass = this.getDueClass(r.responseDue);
    const dueLabel = r.responseDue ? formatDueLabel(r.responseDue) : 'Set due date';
    const fileCount = r.attachments?.length ?? 0;
    const isExpanded = r.id === this.expandedId;

    card.innerHTML = `
      <button type="button" class="tracking-card-summary">
        <div class="tracking-card-main">
          <span class="tracking-card-agency">${escapeHtml(r.agency || 'Untitled')}</span>
          <span class="badge badge--${r.status}">${STATUS_LABELS[r.status]}</span>
        </div>
        <div class="tracking-card-meta">
          <span>Sent ${r.sentAt ? formatRequestDate(r.sentAt) : '—'}</span>
          <span class="tracking-due ${dueClass}">${escapeHtml(dueLabel)}</span>
          ${fileCount > 0 ? `<span>${fileCount} file${fileCount === 1 ? '' : 's'}</span>` : ''}
        </div>
      </button>
      <div class="tracking-card-detail" ${isExpanded ? '' : 'hidden'}>
        <div class="tracking-detail-grid">
          <label class="field">
            <span class="field-label">Sent date</span>
            <input type="date" class="tracking-sent-input" value="${r.sentAt ? r.sentAt.slice(0, 10) : ''}" />
          </label>
          <label class="field">
            <span class="field-label">Response due</span>
            <input type="date" class="tracking-due-input" value="${r.responseDue ?? ''}" />
          </label>
          <label class="field field--full">
            <span class="field-label">Statutory deadline</span>
            <input type="text" readonly value="${escapeAttr(j?.deadline ?? '—')}" />
          </label>
          <label class="field field--full">
            <span class="field-label">Notes</span>
            <textarea class="tracking-notes-input" rows="3" placeholder="Agency contact, extension granted, follow-up calls…">${escapeHtml(r.trackingNotes ?? '')}</textarea>
          </label>
        </div>
        <div class="tracking-files">
          <div class="tracking-files-header">
            <span class="field-label">Files</span>
            <label class="btn btn-secondary btn-sm tracking-upload-btn">
              Upload file
              <input type="file" class="tracking-file-input" hidden multiple />
            </label>
          </div>
          <ul class="tracking-file-list"></ul>
        </div>
        <div class="tracking-detail-actions">
          <button type="button" class="btn btn-ghost btn-sm tracking-open-btn">Open in FOIA Creation</button>
        </div>
      </div>
    `;

    card.querySelector('.tracking-card-summary')!.addEventListener('click', () => {
      this.expandedId = this.expandedId === r.id ? null : r.id;
      this.render(this.currentRequests);
    });

    const sentInput = card.querySelector('.tracking-sent-input') as HTMLInputElement;
    sentInput.addEventListener('change', () => {
      this.callbacks.onUpdate(r.id, {
        sentAt: sentInput.value ? new Date(sentInput.value + 'T12:00:00').toISOString() : undefined,
      });
    });

    const dueInput = card.querySelector('.tracking-due-input') as HTMLInputElement;
    dueInput.addEventListener('change', () => {
      this.callbacks.onUpdate(r.id, { responseDue: dueInput.value || undefined });
    });

    const notesInput = card.querySelector('.tracking-notes-input') as HTMLTextAreaElement;
    notesInput.addEventListener('change', () => {
      this.callbacks.onUpdate(r.id, { trackingNotes: notesInput.value.trim() });
    });

    const fileInput = card.querySelector('.tracking-file-input') as HTMLInputElement;
    fileInput.addEventListener('change', () => void this.handleFileUpload(r.id, fileInput));

    card.querySelector('.tracking-open-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onOpenRequest(r.id);
    });

    this.renderFileList(card, r);
    return card;
  }

  private renderFileList(card: HTMLElement, r: FoiaRequest): void {
    const list = card.querySelector('.tracking-file-list')!;
    const attachments = r.attachments ?? [];

    if (attachments.length === 0) {
      list.innerHTML = '<li class="tracking-file-empty">No files uploaded yet</li>';
      return;
    }

    list.innerHTML = '';
    for (const file of attachments) {
      const li = document.createElement('li');
      li.className = 'tracking-file-item';
      li.innerHTML = `
        <a href="${file.dataUrl}" download="${escapeAttr(file.name)}" class="tracking-file-name">${escapeHtml(file.name)}</a>
        <span class="tracking-file-size">${formatFileSize(file.size)}</span>
        <button type="button" class="btn btn-ghost btn-sm tracking-file-remove">Remove</button>
      `;
      li.querySelector('.tracking-file-remove')!.addEventListener('click', (e) => {
        e.stopPropagation();
        const updated = (r.attachments ?? []).filter((a) => a.id !== file.id);
        this.callbacks.onUpdate(r.id, { attachments: updated });
      });
      list.appendChild(li);
    }
  }

  private async handleFileUpload(requestId: string, input: HTMLInputElement): Promise<void> {
    const files = input.files;
    if (!files?.length) return;

    const request = this.currentRequests.find((r) => r.id === requestId);
    if (!request) return;

    const existing = request.attachments ?? [];

    if (existing.length + files.length > MAX_FILES) {
      this.callbacks.onNotify(`Maximum ${MAX_FILES} files per request`, 'error');
      input.value = '';
      return;
    }

    const newAttachments: RequestAttachment[] = [];

    for (const file of files) {
      if (file.size > MAX_FILE_SIZE) {
        this.callbacks.onNotify(`"${file.name}" exceeds 2 MB limit`, 'error');
        continue;
      }

      const dataUrl = await readFileAsDataUrl(file);
      newAttachments.push({
        id: crypto.randomUUID(),
        name: file.name,
        type: file.type,
        size: file.size,
        addedAt: new Date().toISOString(),
        dataUrl,
      });
    }

    if (newAttachments.length > 0) {
      this.callbacks.onUpdate(requestId, { attachments: [...existing, ...newAttachments] });
      this.callbacks.onNotify(`${newAttachments.length} file${newAttachments.length === 1 ? '' : 's'} uploaded`, 'success');
    }

    input.value = '';
  }

  private getDueClass(responseDue?: string): string {
    if (!responseDue) return 'tracking-due--unset';
    const diff = daysUntilDue(responseDue);
    if (diff < 0) return 'tracking-due--overdue';
    if (diff <= 3) return 'tracking-due--soon';
    return 'tracking-due--ok';
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function escapeHtml(s: string): string {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function escapeAttr(s: string): string {
  return s.replace(/"/g, '&quot;');
}
