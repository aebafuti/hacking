/** 画面全体を一瞬光らせる */
export class ScreenFlash {
  private readonly el: HTMLDivElement;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'screen-flash';
    parent.appendChild(this.el);
  }

  flash(color = '#ffffff', opacity = 0.5, durationMs = 260): void {
    this.el.style.background = color;
    this.el.animate([{ opacity }, { opacity: 0 }], { duration: durationMs, easing: 'ease-out' });
  }
}
