import { jurisdictions } from '../data/jurisdictions';
import type { FoiaRequest } from '../types';

export interface DraftEditorCallbacks {
  onChange: () => void;
  onGenerate: () => void;
}

export class DraftEditor {
  readonly root: HTMLElement;
  private readonly agency: HTMLInputElement;
  private readonly jurisdiction: HTMLSelectElement;
  private readonly email: HTMLInputElement;
  private readonly dateRange: HTMLInputElement;
  private readonly prompt: HTMLTextAreaElement;
  private readonly charCount: HTMLElement;
  private readonly generateBtn: HTMLButtonElement;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    container: HTMLElement,
    private callbacks: DraftEditorCallbacks,
  ) {
    this.root = container;
    this.agency = container.querySelector('#fAgency') as HTMLInputElement;
    this.jurisdiction = container.querySelector('#fJurisdiction') as HTMLSelectElement;
    this.email = container.querySelector('#fEmail') as HTMLInputElement;
    this.dateRange = container.querySelector('#fDateRange') as HTMLInputElement;
    this.prompt = container.querySelector('#fPrompt') as HTMLTextAreaElement;
    this.charCount = container.querySelector('#charCount')!;
    this.generateBtn = container.querySelector('#generateBtn') as HTMLButtonElement;

    this.populateJurisdictions();
    this.bindEvents();
  }

  private populateJurisdictions(): void {
    this.jurisdiction.innerHTML = '';
    for (const j of jurisdictions) {
      const opt = document.createElement('option');
      opt.value = j.value;
      opt.textContent = j.label;
      this.jurisdiction.appendChild(opt);
    }
  }

  private bindEvents(): void {
    const fields = [this.agency, this.jurisdiction, this.email, this.dateRange, this.prompt];
    for (const el of fields) {
      el.addEventListener('input', () => this.scheduleChange());
      el.addEventListener('change', () => this.scheduleChange());
    }

    this.prompt.addEventListener('input', () => {
      this.charCount.textContent = `${this.prompt.value.length} chars`;
    });

    this.generateBtn.addEventListener('click', () => this.callbacks.onGenerate());
  }

  private scheduleChange(): void {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      this.callbacks.onChange();
    }, 300);
  }

  load(request: FoiaRequest): void {
    this.agency.value = request.agency;
    this.jurisdiction.value = request.jurisdiction || 'federal';
    this.email.value = request.email;
    this.dateRange.value = request.dateRange;
    this.prompt.value = request.prompt;
    this.charCount.textContent = `${request.prompt.length} chars`;
  }

  readInto(request: FoiaRequest): void {
    request.agency = this.agency.value.trim();
    request.jurisdiction = this.jurisdiction.value;
    request.email = this.email.value.trim();
    request.dateRange = this.dateRange.value.trim();
    request.prompt = this.prompt.value.trim();
  }

  setGenerating(loading: boolean): void {
    this.generateBtn.disabled = loading;
    this.generateBtn.classList.toggle('is-loading', loading);
  }

  flush(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
      this.callbacks.onChange();
    }
  }
}
