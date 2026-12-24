/** クリア画面 */
export class ClearOverlay {
  private readonly el: HTMLDivElement;
  private readonly title: HTMLDivElement;
  private readyAt = Infinity;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'clear-overlay';
    this.el.innerHTML = `
      <div class="title"><span class="line">BRAINWASH</span><span class="line">COMPLETE</span></div>
      <div class="sub">洗脳率 100%</div>
      <div class="hint">TAP TO RESTART</div>`;
    parent.appendChild(this.el);
    this.title = this.el.querySelector<HTMLDivElement>('.title')!;

    // 画面サイズやフォントの読み込みが変わるたびにタイトルを幅いっぱいに合わせ直す
    new ResizeObserver(() => this.fitTitle()).observe(this.el);
    void document.fonts?.ready.then(() => this.fitTitle());
  }

  /** 長いほうの行が画面幅（左右の余白を除く）にちょうど収まる文字サイズにする */
  private fitTitle(): void {
    const style = getComputedStyle(this.el);
    const available =
      this.el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    if (available <= 0) return;

    const REF = 100; // 計測用の基準サイズ(px)
    this.title.style.fontSize = `${REF}px`;
    const lines = this.title.querySelectorAll<HTMLElement>('.line');
    // offsetWidth はグリッチ演出の transform の影響を受けない
    const widest = Math.max(...Array.from(lines, (l) => l.offsetWidth));
    if (widest > 0) this.title.style.fontSize = `${(REF * available) / widest}px`;
  }

  show(): void {
    this.fitTitle();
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
