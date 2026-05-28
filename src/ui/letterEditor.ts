import {
  buildRequestMailto,
  isMailtoTooLong,
  MAILTO_SAFE_LENGTH,
} from '../lib/mailto';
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
  private readonly mailLink: HTMLAnchorElement;
  private readonly mailFallback: HTMLElement;
  private readonly copyMailtoBtn: HTMLButtonElement;
  private readonly statusSelect: HTMLSelectElement;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private currentRequest: FoiaRequest | null = null;

  constructor(
    container: HTMLElement,
    private callbacks: LetterEditorCallbacks,
  ) {
    this.root = container;
    this.letterBody = container.querySelector('#letterBody')!;
    this.mailLink = container.querySelector('#mailLink') as HTMLAnchorElement;
    this.mailFallback = container.querySelector('#mailFallback')!;
    this.copyMailtoBtn = container.querySelector('#copyMailtoBtn') as HTMLButtonElement;
    this.statusSelect = container.querySelector('#letterStatus') as HTMLSelectElement;

    container.querySelector('#copyLetterBtn')!.addEventListener('click', () => this.copyLetter());
    container.querySelector('#markSentBtn')!.addEventListener('click', () => this.callbacks.onMarkSent());
    container.querySelector('#editDraftBtn')!.addEventListener('click', () => this.callbacks.onEdit());
    this.copyMailtoBtn.addEventListener('click', () => this.copyMailto());
    this.statusSelect.addEventListener('change', () => {
      this.callbacks.onStatusChange(this.statusSelect.value as RequestStatus);
    });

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
    this.updateMailLink();
  }

  readLetter(): string {
    return this.letterBody.textContent ?? '';
  }

  setLetter(text: string): void {
    this.letterBody.textContent = text;
    this.updateMailLink();
  }

  updateMailLink(): void {
    const r = this.currentRequest;
    if (!r) return;

    const letter = this.readLetter();
    const url = buildRequestMailto(r.agency, r.email, letter);
    const tooLong = isMailtoTooLong(url);

    if (tooLong) {
      this.mailLink.hidden = true;
      this.mailLink.removeAttribute('href');
      this.mailFallback.hidden = false;
      this.copyMailtoBtn.hidden = false;
      this.mailFallback.textContent = `Letter is too long for a one-click mail link (limit ~${MAILTO_SAFE_LENGTH} characters). Use Copy letter or Copy mailto link below.`;
    } else {
      this.mailLink.hidden = false;
      this.mailLink.href = url;
      this.mailFallback.hidden = true;
      this.copyMailtoBtn.hidden = true;
    }
  }

  async copyLetterToClipboard(): Promise<void> {
    const text = this.readLetter();
    await navigator.clipboard.writeText(text);
  }

  private async copyLetter(): Promise<void> {
    await this.copyLetterToClipboard();
    this.callbacks.onCopied?.('Letter copied to clipboard');
  }

  private async copyMailto(): Promise<void> {
    const r = this.currentRequest;
    if (!r) return;
    const url = buildRequestMailto(r.agency, r.email, this.readLetter());
    await navigator.clipboard.writeText(url);
    this.callbacks.onCopied?.('Mailto link copied to clipboard');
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
