import './styles/tokens.css';
import './styles/layout.css';
import './styles/components.css';

import { generateLetter } from './lib/api';
import { calculateResponseDue } from './lib/deadlines';
import {
  createRequest,
  loadApiKey,
  loadReporter,
  loadRequests,
  saveApiKey,
  saveReporter,
  saveRequests,
} from './lib/storage';
import { DraftEditor } from './ui/draftEditor';
import { LetterEditor } from './ui/letterEditor';
import { RequestLog } from './ui/requestLog';
import { showReporterModal } from './ui/reporterModal';
import { StatusBar } from './ui/statusBar';
import { TrackingPanel } from './ui/trackingPanel';
import type { AppSection, EditorView, FoiaRequest, Reporter, RequestStatus } from './types';

class App {
  requests: FoiaRequest[] = loadRequests();
  reporter: Reporter | null = loadReporter();
  apiKey: string = loadApiKey();
  activeId: string | null = null;
  view: EditorView = 'draft';
  section: AppSection = 'creation';

  private readonly statusBar: StatusBar;
  private readonly requestLog: RequestLog;
  private readonly draftEditor: DraftEditor;
  private readonly letterEditor: LetterEditor;
  private readonly trackingPanel: TrackingPanel;

  private readonly creationSection: HTMLElement;
  private readonly trackingSection: HTMLElement;
  private readonly editorEmpty: HTMLElement;
  private readonly editorContent: HTMLElement;
  private readonly editorTitle: HTMLElement;
  private readonly letterTab: HTMLButtonElement;
  private readonly draftPanel: HTMLElement;
  private readonly letterPanel: HTMLElement;
  private readonly editorStatus: HTMLSelectElement;
  private readonly reporterName: HTMLElement;
  private readonly reporterOutlet: HTMLElement;

  constructor() {
    this.statusBar = new StatusBar(document.getElementById('statusBar')!);

    this.creationSection = document.getElementById('creationSection')!;
    this.trackingSection = document.getElementById('trackingSection')!;
    this.editorEmpty = document.getElementById('editorEmpty')!;
    this.editorContent = document.getElementById('editorContent')!;
    this.editorTitle = document.getElementById('editorTitle')!;
    this.letterTab = document.getElementById('letterTab') as HTMLButtonElement;
    this.draftPanel = document.getElementById('draftPanel')!;
    this.letterPanel = document.getElementById('letterPanel')!;
    this.editorStatus = document.getElementById('editorStatus') as HTMLSelectElement;
    this.reporterName = document.getElementById('reporterName')!;
    this.reporterOutlet = document.getElementById('reporterOutlet')!;

    this.populateEditorStatus();

    this.requestLog = new RequestLog(document.getElementById('requestLogPanel')!, {
      onSelect: (id) => this.selectRequest(id),
      onNew: () => this.newRequest(),
    });

    this.draftEditor = new DraftEditor(document.getElementById('draftPanel')!, {
      onChange: () => this.syncActiveFromForm(),
      onGenerate: () => void this.handleGenerate(),
    });

    this.letterEditor = new LetterEditor(document.getElementById('letterPanel')!, {
      onLetterChange: () => this.syncActiveFromLetter(),
      onMarkSent: () => this.setRequestStatus('sent'),
      onEdit: () => this.setView('draft'),
      onStatusChange: (s) => this.setRequestStatus(s),
      onCopied: (msg) => this.statusBar.set('success', msg),
    });

    this.trackingPanel = new TrackingPanel(document.getElementById('trackingPanel')!, {
      onUpdate: (id, updates) => this.updateRequest(id, updates),
      onOpenRequest: (id) => {
        this.setSection('creation');
        this.selectRequest(id);
      },
      onNotify: (msg, type) => this.statusBar.set(type === 'error' ? 'error' : 'success', msg),
    });

    document.querySelectorAll('.view-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = (btn as HTMLElement).dataset.view as EditorView;
        if (v === 'letter' && this.letterTab.disabled) return;
        this.setView(v);
      });
    });

    document.querySelectorAll('.app-nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = (btn as HTMLElement).dataset.section as AppSection;
        this.setSection(s);
      });
    });

    this.editorStatus.addEventListener('change', () => {
      this.setRequestStatus(this.editorStatus.value as RequestStatus);
    });

    document.getElementById('editReporterBtn')!.addEventListener('click', () => {
      this.openReporterModal();
    });

    this.updateReporterHeader();
    this.requestLog.render(this.requests, this.activeId);
    this.trackingPanel.render(this.requests);

    if (this.requests.length > 0 && !this.activeId) {
      const newest = [...this.requests].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )[0];
      this.selectRequest(newest.id);
    }

    if (!this.reporter) {
      this.openReporterModal(true);
    }
  }

  private setSection(section: AppSection): void {
    this.section = section;
    this.creationSection.hidden = section !== 'creation';
    this.trackingSection.hidden = section !== 'tracking';

    document.querySelectorAll('.app-nav-tab').forEach((btn) => {
      const el = btn as HTMLElement;
      el.classList.toggle('app-nav-tab--active', el.dataset.section === section);
    });

    if (section === 'tracking') {
      this.trackingPanel.render(this.requests);
    }
  }

  private populateEditorStatus(): void {
    const statuses: { value: RequestStatus; label: string }[] = [
      { value: 'draft', label: 'DRAFT' },
      { value: 'sent', label: 'SENT' },
      { value: 'pending', label: 'PENDING' },
      { value: 'received', label: 'RECEIVED' },
    ];
    for (const s of statuses) {
      const opt = document.createElement('option');
      opt.value = s.value;
      opt.textContent = s.label;
      this.editorStatus.appendChild(opt);
    }
  }

  private openReporterModal(isFirstSetup = false): void {
    showReporterModal(this.reporter, this.apiKey, (payload) => {
      this.reporter = payload.reporter;
      this.apiKey = payload.apiKey;
      saveReporter(payload.reporter);
      saveApiKey(payload.apiKey);
      this.updateReporterHeader();
    }, isFirstSetup);
  }

  private updateReporterHeader(): void {
    if (!this.reporter) {
      this.reporterName.textContent = 'Set up your profile';
      this.reporterOutlet.textContent = '';
      return;
    }
    this.reporterName.textContent = this.reporter.name;
    this.reporterOutlet.textContent = this.reporter.outlet;
  }

  private getActive(): FoiaRequest | undefined {
    return this.requests.find((r) => r.id === this.activeId);
  }

  private persist(): void {
    saveRequests(this.requests);
    this.requestLog.render(this.requests, this.activeId);
    if (this.section === 'tracking') {
      this.trackingPanel.render(this.requests);
    }
  }

  private updateRequest(id: string, updates: Partial<FoiaRequest>): void {
    const r = this.requests.find((req) => req.id === id);
    if (!r) return;
    Object.assign(r, updates);
    this.persist();
    this.trackingPanel.render(this.requests);
  }

  private applyTrackingFields(r: FoiaRequest, status: RequestStatus): void {
    if (status !== 'draft' && !r.sentAt) {
      r.sentAt = new Date().toISOString();
      if (!r.responseDue) {
        const due = calculateResponseDue(r.sentAt, r.jurisdiction);
        if (due) r.responseDue = due;
      }
    }
    if (status === 'draft') {
      r.sentAt = undefined;
      r.responseDue = undefined;
    }
  }

  private newRequest(): void {
    const r = createRequest();
    this.requests.push(r);
    this.persist();
    this.selectRequest(r.id);
  }

  private selectRequest(id: string): void {
    this.draftEditor.flush();
    this.letterEditor.flush();

    this.activeId = id;
    const r = this.getActive();
    if (!r) return;

    this.editorEmpty.hidden = true;
    this.editorContent.hidden = false;
    this.editorTitle.textContent = r.agency || 'New Request';
    this.editorStatus.value = r.status;

    this.draftEditor.load(r);
    this.letterEditor.bindRequest(r);
    this.letterEditor.load(r);

    const hasLetter = Boolean(r.letter.trim());
    this.letterTab.disabled = !hasLetter;

    this.setView(hasLetter && this.view === 'letter' ? 'letter' : 'draft');
    this.requestLog.render(this.requests, this.activeId);
  }

  private setView(view: EditorView): void {
    const r = this.getActive();
    if (view === 'letter' && (!r?.letter.trim())) {
      view = 'draft';
    }

    this.view = view;
    this.draftPanel.hidden = view !== 'draft';
    this.letterPanel.hidden = view !== 'letter';

    document.querySelectorAll('.view-tab').forEach((btn) => {
      const el = btn as HTMLElement;
      el.classList.toggle('view-tab--active', el.dataset.view === view);
    });

    if (view === 'letter' && r) {
      this.letterEditor.load(r);
    }
  }

  private syncActiveFromForm(): void {
    const r = this.getActive();
    if (!r) return;
    this.draftEditor.readInto(r);
    this.editorTitle.textContent = r.agency || 'New Request';
    this.persist();
  }

  private syncActiveFromLetter(): void {
    const r = this.getActive();
    if (!r) return;
    r.letter = this.letterEditor.readLetter();
    this.letterEditor.updateMailLink();
    this.persist();
  }

  private setRequestStatus(status: RequestStatus): void {
    const r = this.getActive();
    if (!r) return;
    r.status = status;
    this.applyTrackingFields(r, status);
    this.editorStatus.value = status;
    const letterStatus = document.getElementById('letterStatus') as HTMLSelectElement;
    if (letterStatus) letterStatus.value = status;
    this.persist();
    const msg =
      status === 'sent'
        ? 'Marked sent — view in Tracking tab for deadlines'
        : `Status set to ${status.toUpperCase()}`;
    this.statusBar.set('success', msg);
  }

  private async handleGenerate(): Promise<void> {
    if (!this.reporter) {
      this.openReporterModal(true);
      this.statusBar.set('error', 'Set up your reporter profile first');
      return;
    }

    this.draftEditor.flush();
    const r = this.getActive();
    if (!r) return;

    if (!r.prompt.trim()) {
      this.statusBar.set('error', 'Enter a description of the records you need');
      return;
    }

    this.statusBar.set('generating');
    this.draftEditor.setGenerating(true);

    try {
      const { letter, mode } = await generateLetter(r, this.reporter, this.apiKey);
      r.letter = letter;
      this.persist();

      this.letterTab.disabled = false;
      this.letterEditor.load(r);
      this.setView('letter');
      const msg =
        mode === 'demo'
          ? 'Demo letter ready — add your API key in Settings for live generation'
          : 'Letter ready — review and use Open in Mail';
      this.statusBar.set('success', msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate letter';
      this.statusBar.set('error', msg);
    } finally {
      this.draftEditor.setGenerating(false);
    }
  }
}

new App();
