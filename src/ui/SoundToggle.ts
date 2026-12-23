import type { AudioManager } from '@/audio/AudioManager';

const STORAGE_KEY = 'android-hacking:muted';

const ICON_ON = `<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>
  <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
</svg>`;
const ICON_OFF = `<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>
  <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
</svg>`;

/**
 * 画面右下の音声 ON/OFF ボタン。
 * 状態はブラウザに保存され、次回起動時も引き継ぐ。M キーでも切り替え可能。
 */
export class SoundToggle {
  private readonly el: HTMLButtonElement;

  constructor(parent: HTMLElement, private readonly audio: AudioManager) {
    this.el = document.createElement('button');
    this.el.type = 'button';
    this.el.className = 'sound-toggle';
    parent.appendChild(this.el);

    // ゲーム側のクリック判定（ハッキングの停止・リスタート）に伝えない
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.addEventListener('click', () => this.toggle());
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyM') this.toggle();
    });

    this.apply(localStorage.getItem(STORAGE_KEY) === '1');
  }

  private toggle(): void {
    this.audio.unlock();
    this.apply(!this.audio.isMuted);
    this.el.blur(); // Space キーがボタンに奪われないように
  }

  private apply(muted: boolean): void {
    this.audio.setMuted(muted);
    localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
    this.el.classList.toggle('is-muted', muted);
    this.el.innerHTML = `${muted ? ICON_OFF : ICON_ON}<span>${muted ? 'OFF' : 'ON'}</span>`;
    this.el.setAttribute('aria-label', muted ? '音声をONにする' : '音声をOFFにする');
  }
}
