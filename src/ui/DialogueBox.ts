/**
 * 画面下部の台詞ウィンドウ（2行まで）。
 * テキストが空なら非表示。
 */
export class DialogueBox {
  private readonly el: HTMLDivElement;
  private readonly textEl: HTMLParagraphElement;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'dialogue is-hidden';
    this.el.innerHTML = `<p class="text"></p>`;
    this.textEl = this.el.querySelector('.text')!;
    parent.appendChild(this.el);
  }

  show(text: string): void {
    this.textEl.textContent = text;
    this.el.classList.toggle('is-hidden', text === '');
    if (text === '') return;

    // 新しい台詞が来たことが分かるよう、枠を一瞬光らせる
    this.el.classList.remove('is-new');
    void this.el.offsetWidth;
    this.el.classList.add('is-new');
  }

  hide(): void {
    this.show('');
  }
}
