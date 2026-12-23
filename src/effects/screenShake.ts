import { STAGE_WIDTH } from '@/game/config';

const rand = (min: number, max: number): number => min + Math.random() * (max - min);

/**
 * 画面揺れ演出
 * @param strength 揺れ幅（ステージ座標 px）
 */
export function screenShake(target: HTMLElement, strength = 12, durationMs = 350): void {
  const scale = target.clientWidth / STAGE_WIDTH;
  const steps = 12;
  const frames: Keyframe[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = strength * scale * (1 - i / steps);
    const x = i === steps ? 0 : rand(-s, s);
    const y = i === steps ? 0 : rand(-s, s);
    frames.push({ transform: `translate(${x}px, ${y}px)` });
  }
  target.animate(frames, { duration: durationMs, easing: 'linear' });
}
