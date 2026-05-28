import type { AppStatus } from '../types';

export class StatusBar {
  private readonly dot: HTMLElement;
  private readonly text: HTMLElement;
  private resetTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(root: HTMLElement) {
    this.dot = root.querySelector('.status-dot')!;
    this.text = root.querySelector('.status-text')!;
  }

  set(state: AppStatus, message?: string): void {
    if (this.resetTimer) {
      clearTimeout(this.resetTimer);
      this.resetTimer = null;
    }

    this.dot.className = 'status-dot';
    this.dot.classList.add(`status-dot--${state}`);

    const labels: Record<AppStatus, string> = {
      idle: 'Ready',
      generating: 'Generating letter…',
      success: message ?? 'Letter ready',
      error: message ?? 'Something went wrong',
    };

    this.text.textContent = message ?? labels[state];

    if (state === 'success') {
      this.resetTimer = setTimeout(() => this.set('idle'), 4000);
    }
  }
}
