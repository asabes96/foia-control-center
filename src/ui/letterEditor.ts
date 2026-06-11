import { buildRequestMailto } from '../lib/mailto';
import type { FoiaRequest, RequestStatus } from '../types';

const STATUS_OPTIONS: { value: RequestStatus; label: string }[] = [
  { value: 'draft', label: 'DRAFT' },
  { value: 'sent', label: 'SENT' },
  { value: 'pending', label: 'PENDING' },
  { value: 'received', label: 'RECEIVED' },
];

export interface LetterEditorCallbacks {
  onLetterChange: () => void;
  onMarkSent: () => void;
  onEdit: () => void;
  onStatusChange: (status: RequestStatus) => void;
  onCopied?: (label: string) => void;
}

export class LetterEditor {
  readonly root: HTMLElement;
  private readonly letterBody: HTMLElement;
  private readonly mailtoBar: HTMLElement;
  private readonly mailtoUrl: HTMLInputElement;
  private readonly statusSelect: HTMLSelectElement;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private currentRequest: FoiaRequest | null = null;

  constructor(
    container: HTMLElement,
    private callbacks: LetterEditorCallbacks,
  ) {
    this.root = container;
    this.letterBody = container.querySelector('#letterBody')!;
    this.mailtoBar = container.querySelector('#mailtoBar')!;
    this.mailtoUrl = container.querySelector('#mailtoUrl') as HTMLInputElement;
    this.statusSelect = container.querySelector('#letterStatus') as HTMLSelectElement;

    container.querySelector('#openMailBtn')!.addEventListener('click', () => this.showMailto());
    container.querySelector('#copyLetterBtn')!.addEventListener('click', () => this.copyLetter());
    container.querySelector('#markSentBtn')!.addEventListener('click', () => this.callbacks.onMarkSent());
    container.querySelector('#editDraftBtn')!.addEventListener('click', () => this.callbacks.onEdit());
    this.statusSelect.addEventListener('change', () => {
      this.callbacks.onStatusChange(this.statusSelect.value as RequestStatus);
    });

    const selectUrl = () => this.mailtoUrl.select();
    this.mailtoUrl.addEventListener('click', selectUrl);
    this.mailtoUrl.addEventListener('focus', selectUrl);

    this.letterBody.addEventListener('input', () => this.scheduleChange());

    for (const opt of STATUS_OPTIONS) {
      const el = document.createElement('option');
      el.value = opt.value;
      el.textContent = opt.label;
      this.statusSelect.appendChild(el);
    }
  }

  private scheduleChange(): void {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      this.callbacks.onLetterChange();
    }, 300);
  }

  load(request: FoiaRequest): void {
    this.currentRequest = request;
    this.letterBody.textContent = request.letter;
    this.statusSelect.value = request.status;
    this.updateMailtoValue();
  }

  readLetter(): string {
    return this.letterBody.textContent ?? '';
  }

  setLetter(text: string): void {
    this.letterBody.textContent = text;
    this.updateMailtoValue();
  }

  updateMailLink(): void {
    this.updateMailtoValue();
  }

  private updateMailtoValue(): void {
    const r = this.currentRequest;
    if (!r) return;
    const mailto = buildRequestMailto(r.agency, r.email, this.readLetter());
    this.mailtoUrl.value = mailto;
  }

  private showMailto(): void {
    this.updateMailtoValue();
    this.mailtoBar.hidden = false;
    this.mailtoUrl.focus();
    this.mailtoUrl.select();
  }

  async copyLetterToClipboard(): Promise<void> {
    const text = this.readLetter();
    await navigator.clipboard.writeText(text);
  }

  private async copyLetter(): Promise<void> {
    await this.copyLetterToClipboard();
    this.callbacks.onCopied?.('Letter copied to clipboard');
  }

  flush(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
      this.callbacks.onLetterChange();
    }
  }

  bindRequest(request: FoiaRequest): void {
    this.currentRequest = request;
  }
}
