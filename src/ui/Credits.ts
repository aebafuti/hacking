import credits from '@/data/credits.json';

/**
 * タイトル画面右下のクレジットボタンと、クリックで開くクレジット表示。
 * 表示内容は src/data/credits.json で編集する。
 */
export class Credits {
  private readonly button: HTMLButtonElement;
  private readonly overlay: HTMLDivElement;

  constructor(parent: HTMLElement) {
    this.button = document.createElement('button');
    this.button.type = 'button';
    this.button.className = 'credits-button';
    this.button.textContent = 'CREDIT';

    this.overlay = document.createElement('div');
    this.overlay.className = 'credits-overlay';
    this.overlay.hidden = true;
    this.overlay.append(this.createPanel());
    parent.append(this.button, this.overlay);

    // タイトル画面のクリック判定（ゲーム開始）に伝えない
    this.button.addEventListener('click', (e) => {
      e.stopPropagation();
      this.open();
    });
    // ボタン選択中の Space / Enter はボタンを押す操作なので、ゲーム側のキー操作に伝えない
    this.button.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'Enter') e.stopPropagation();
    });
    this.overlay.addEventListener('click', (e) => {
      e.stopPropagation();
      this.close();
    });
  }

  get isOpen(): boolean {
    return !this.overlay.hidden;
  }

  open(): void {
    this.overlay.hidden = false;
    this.button.blur(); // Space / Enter キーがボタンに奪われないように
  }

  close(): void {
    this.overlay.hidden = true;
  }

  private createPanel(): HTMLDivElement {
    const panel = document.createElement('div');
    panel.className = 'credits-panel';
    for (const { heading, lines } of credits.sections) {
      const section = document.createElement('section');
      const h2 = document.createElement('h2');
      h2.textContent = heading;
      section.append(h2);
      for (const line of lines) {
        const p = document.createElement('p');
        p.textContent = line;
        section.append(p);
      }
      panel.append(section);
    }
    return panel;
  }
}
