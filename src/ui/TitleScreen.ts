/**
 * タイトル画面。
 * タップ（クリック）または Space / Enter で消え、onStart を呼ぶ。
 */
export class TitleScreen {
  private readonly el: HTMLDivElement;
  private started = false;

  constructor(
    parent: HTMLElement,
    private readonly onStart: () => void,
  ) {
    this.el = document.createElement('div');
    this.el.className = 'title-screen';
    this.el.innerHTML = `
      <h1 class="title-logo">
        <span class="line1">アンドロイド</span>
        <span class="line2">洗脳ハッキング</span>
      </h1>
      <div class="title-hint">-Tap Start-</div>`;
    parent.appendChild(this.el);

    // ゲーム側のクリック判定に伝えない
    this.el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.start();
    });
    window.addEventListener('keydown', this.onKeyDown);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    e.preventDefault();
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
