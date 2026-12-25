import { Credits } from '@/ui/Credits';

/**
 * タイトル画面。
 * タップ（クリック）または Space / Enter で消え、onStart を呼ぶ。
 * スマホのブラウザはタッチの pointerdown では音声の再生を許可しないため、
 * 開始は click（指を離した時）で行う。
 */
export class TitleScreen {
  private readonly el: HTMLDivElement;
  private readonly credits: Credits;
  private started = false;

  constructor(
    parent: HTMLElement,
    private readonly onStart: () => void,
  ) {
    this.el = document.createElement('div');
    this.el.className = 'title-screen';
    this.el.innerHTML = `
      <h1 class="title-logo">
        <span class="line1">ANDROID</span>
        <span class="line2">BRAINWASH</span>
      </h1>
      <div class="title-hint">-Tap Start-</div>`;
    this.credits = new Credits(this.el);
    parent.appendChild(this.el);

    // ゲーム側のクリック判定に伝えない
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.addEventListener('click', () => this.start());
    window.addEventListener('keydown', this.onKeyDown);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    // クレジット表示中は閉じる操作だけを受け付け、ゲームは開始しない
    if (this.credits.isOpen) {
      if (e.code !== 'Space' && e.code !== 'Enter' && e.code !== 'Escape') return;
      e.preventDefault();
      if (!e.repeat) this.credits.close();
      return;
    }
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    e.preventDefault();
    if (e.repeat) return;
    this.start();
  };

  private start(): void {
    if (this.started) return;
    this.started = true;
    window.removeEventListener('keydown', this.onKeyDown);

    this.el.classList.add('is-leaving');
    this.el.addEventListener('transitionend', () => this.el.remove(), { once: true });
    this.onStart();
  }
}
