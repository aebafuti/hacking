const SEGMENTS = 20;

/** 画面上部の洗脳率表示 */
export class BrainwashMeter {
  private readonly el: HTMLDivElement;
  private readonly valueEl: HTMLSpanElement;
  private readonly segs: HTMLSpanElement[] = [];
  private readonly underline: HTMLDivElement;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'brainwash-meter';
    this.el.innerHTML = `
      <span class="label">洗脳率</span>
      <span class="slash"></span>
      <span class="num"><span class="value">0</span><span class="unit">%</span></span>
      <div class="bar-wrap"><div class="bar"></div><div class="underline"></div></div>`;
    this.valueEl = this.el.querySelector('.value')!;
    this.underline = this.el.querySelector('.underline')!;
    const bar = this.el.querySelector('.bar')!;
    for (let i = 0; i < SEGMENTS; i++) {
      const seg = document.createElement('span');
      seg.className = 'seg';
      // 紫 → マゼンタのグラデーション
      const t = i / (SEGMENTS - 1);
      seg.style.setProperty('--seg-color', `hsl(${270 + t * 45} 95% ${60 + t * 5}%)`);
      bar.appendChild(seg);
      this.segs.push(seg);
    }
    parent.appendChild(this.el);
  }

  set(percent: number): void {
    const p = Math.max(0, Math.min(100, percent));
    this.valueEl.textContent = String(Math.round(p));
    const on = Math.round((p / 100) * SEGMENTS);
    this.segs.forEach((s, i) => s.classList.toggle('on', i < on));
    this.underline.style.width = `${p}%`;
    this.el.classList.remove('is-bump');
    void this.el.offsetWidth;
    this.el.classList.add('is-bump');
  }
}
