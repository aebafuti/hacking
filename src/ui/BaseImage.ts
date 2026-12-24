import { BASE_IMAGES } from '@/game/config';

/**
 * 洗脳率に応じて切り替わるベース画像。
 * 0% の画像はステージの背景（main.css）で、その上に各段階の画像を重ねてフェードさせる。
 * 最初に全て読み込んでおくので、切り替え時に待ちが出ない。
 */
export class BaseImage {
  private readonly layers: { min: number; el: HTMLImageElement }[];

  constructor(parent: HTMLElement) {
    this.layers = BASE_IMAGES.map(({ min, file }) => {
      const el = document.createElement('img');
      el.className = 'base-image';
      el.alt = '';
      el.draggable = false;
      el.src = `${import.meta.env.BASE_URL}images/${file}`;
      parent.appendChild(el);
      return { min, el };
    });
  }

  set(percent: number): void {
    for (const { min, el } of this.layers) el.classList.toggle('is-visible', percent >= min);
  }
}
