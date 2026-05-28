export type RequestStatus = 'draft' | 'sent' | 'pending' | 'received';

export type AppStatus = 'idle' | 'generating' | 'success' | 'error';

export type EditorView = 'draft' | 'letter';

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
}

export interface Jurisdiction {
  value: string;
  label: string;
  statute: string;
  deadline: string;
}
