/** クリア画面 */
export class ClearOverlay {
  private readonly el: HTMLDivElement;
  private readyAt = Infinity;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'clear-overlay';
    this.el.innerHTML = `
      <div class="title">BRAINWASH COMPLETE</div>
      <div class="sub">洗脳率 100%</div>
      <div class="hint">CLICK TO RESTART</div>`;
    parent.appendChild(this.el);
  }

  show(): void {
    this.el.classList.add('is-visible');
    this.readyAt = performance.now() + 1200;
  }

  hide(): void {
    this.el.classList.remove('is-visible');
    this.readyAt = Infinity;
  }

  /** 誤クリック防止のため、表示から少し経つまで受け付けない */
  get canDismiss(): boolean {
    return performance.now() >= this.readyAt;
  }
}
