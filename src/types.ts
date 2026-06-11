export type RequestStatus = 'draft' | 'sent' | 'pending' | 'received';

export type AppStatus = 'idle' | 'generating' | 'success' | 'error';

export type EditorView = 'draft' | 'letter';

export type AppSection = 'creation' | 'tracking';

export interface RequestAttachment {
  id: string;
  name: string;
  type: string;
  size: number;
  addedAt: string;
  dataUrl: string;
}

export interface Reporter {
  name: string;
  title: string;
  outlet: string;
  email: string;
}

export interface FoiaRequest {
  id: string;
  agency: string;
  jurisdiction: string;
  email: string;
  dateRange: string;
  prompt: string;
  letter: string;
  status: RequestStatus;
  createdAt: string;
  sentAt?: string;
  responseDue?: string;
  trackingNotes?: string;
  attachments?: RequestAttachment[];
}

export interface Jurisdiction {
  value: string;
  label: string;
  statute: string;
  deadline: string;
}
