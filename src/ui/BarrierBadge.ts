import { STAGE_HEIGHT, STAGE_WIDTH } from '@/game/config';

const LOCK_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="4.5" y="11" width="15" height="10" rx="2" fill="currentColor"/></svg>`;
const UNLOCK_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 9.6-2" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="4.5" y="11" width="15" height="10" rx="2" fill="currentColor"/></svg>`;

/** 頭部の下に出す「防壁 n/4」表示（n は残っている防壁の数。解除するたびに減る） */
export class BarrierBadge {
  private readonly el: HTMLDivElement;

  constructor(parent: HTMLElement, x: number, y: number) {
    this.el = document.createElement('div');
    this.el.className = 'barrier-badge';
    this.el.style.left = `${(x / STAGE_WIDTH) * 100}%`;
    this.el.style.top = `${(y / STAGE_HEIGHT) * 100}%`;
    parent.appendChild(this.el);
  }

  /** バッジに重ねて「ACCESS GRANTED」を一瞬表示する */
  announce(): void {
    const parent = this.el.parentElement;
    if (!parent) return;
    parent.querySelector('.awaken-text')?.remove();
    const text = document.createElement('div');
    text.className = 'awaken-text';
    text.textContent = 'ACCESS GRANTED';
    // バッジの中心に合わせる（位置は親要素に対する % なので画面サイズが変わってもずれない）
    const cy = this.el.offsetTop + this.el.offsetHeight / 2;
    text.style.left = this.el.style.left;
    text.style.top = `${(cy / parent.clientHeight) * 100}%`;
    parent.appendChild(text);
    window.setTimeout(() => text.remove(), 1800);
  }

  set(unlocked: number, total: number): void {
    const remaining = Math.max(0, total - unlocked);
    const open = remaining === 0;
    this.el.classList.toggle('is-open', open);
    this.el.innerHTML = open
      ? `${UNLOCK_SVG}<span>ACCESS</span>`
      : `${LOCK_SVG}<span>防壁 ${remaining}/${total}</span>`;
  }
}
