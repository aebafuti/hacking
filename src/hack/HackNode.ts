import type { BarrierState, HackDifficulty, PartDef } from '@/game/types';
import { HACK_FAIL_COOLDOWN, RESTORE_WARNING_SEC, STAGE_HEIGHT, STAGE_WIDTH } from '@/game/config';

const TAU = Math.PI * 2;
/** SVG viewBox 上のリング半径。viewBox は ±VIEW */
const R = 90;
const VIEW = 112;
/** 防壁ランプの中心を置く半径（印や当たり範囲に重ならないリングの外側） */
const LAMP_R = 104;

/** 0 = 真上、時計回りの角度で座標を返す */
function polar(r: number, a: number): [number, number] {
  return [r * Math.sin(a), -r * Math.cos(a)];
}

function arcPath(r: number, a0: number, a1: number): string {
  const [x0, y0] = polar(r, a0);
  const [x1, y1] = polar(r, a1);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

function angleDiff(a: number, b: number): number {
  const d = (((a - b) % TAU) + TAU) % TAU;
  return d > Math.PI ? TAU - d : d;
}

function buildSvg(): string {
  const ticks: string[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const major = i % 3 === 0;
    const [x0, y0] = polar(major ? 95 : 96, a);
    const [x1, y1] = polar(major ? 106 : 100, a);
    ticks.push(`<line class="${major ? 'tick major' : 'tick'}" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"/>`);
  }
  return `
<svg viewBox="${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}" aria-hidden="true">
  <circle class="ring-fill" r="${R}"/>
  <circle class="ring-inner" r="${R - 12}"/>
  <circle class="ring-back" r="${R}"/>
  <circle class="ring" r="${R}"/>
  <circle class="ring-outer" r="${VIEW - 2}"/>
  <g class="ticks">${ticks.join('')}</g>
  <path class="timer-arc"/>
  <path class="target-arc"/>
  <g class="marker"><path d="M0 ${-R + 4} L-8 ${-R - 12} L8 ${-R - 12} Z"/><line x1="0" y1="${-R + 4}" x2="0" y2="${-R + 22}"/></g>
</svg>
<div class="timer"></div>`;
}

/** 円形ハッキングUI 1つ分（表示とタイミング判定） */
export class HackNode {
  readonly el: HTMLDivElement;
  state: BarrierState = 'locked';
  /** 防壁が時間経過で復旧したときに呼ばれる */
  onRestored?: (node: HackNode) => void;

  private angle = 0;
  private speed = 0;
  private target = 0;
  private arcHalf = 0;
  private restoreLeft = 0;
  private restoreTotal = 0;
  private cooldown = 0;
  private disabled = false;

  private readonly lamps = new Map<PartDef['id'], SVGGElement>();
  private readonly targetArc: SVGPathElement;
  private readonly timerArc: SVGPathElement;
  private readonly marker: SVGGElement;
  private readonly timerEl: HTMLDivElement;

  constructor(parent: HTMLElement, readonly def: PartDef) {
    this.el = document.createElement('div');
    this.el.className = 'hack-node';
    this.el.dataset.part = def.id;
    // リング(R)が def.radius に一致するように要素サイズを決める
    const half = (def.radius * VIEW) / R;
    Object.assign(this.el.style, {
      left: `${((def.x - half) / STAGE_WIDTH) * 100}%`,
      top: `${((def.y - half) / STAGE_HEIGHT) * 100}%`,
      width: `${((half * 2) / STAGE_WIDTH) * 100}%`,
      height: `${((half * 2) / STAGE_HEIGHT) * 100}%`,
    });
    this.el.innerHTML = buildSvg();
    this.targetArc = this.el.querySelector('.target-arc')!;
    this.timerArc = this.el.querySelector('.timer-arc')!;
    this.marker = this.el.querySelector('.marker')!;
    this.timerEl = this.el.querySelector('.timer')!;
    parent.appendChild(this.el);
    this.refresh();
  }

  get canStart(): boolean {
    return this.state === 'locked' && this.cooldown <= 0 && !this.disabled;
  }

  get isDisabled(): boolean {
    return this.disabled;
  }

  /** ハッキング開始：印が円周上を回り始める */
  startHack({ speed, arcHalf }: HackDifficulty): void {
    this.state = 'hacking';
    this.speed = speed * (Math.random() < 0.5 ? 1 : -1);
    this.arcHalf = arcHalf;
    this.target = Math.random() * TAU;
    this.angle = this.target + Math.PI; // 反対側からスタート
    this.targetArc.setAttribute('d', arcPath(R, this.target - arcHalf, this.target + arcHalf));
    this.updateMarker();
    this.refresh();
  }

  /** 印を止めて判定。成功なら true（成功時の状態遷移は呼び出し側が行う） */
  judge(): boolean {
    const ok = angleDiff(this.angle, this.target) <= this.arcHalf;
    if (!ok) {
      this.state = 'locked';
      this.cooldown = HACK_FAIL_COOLDOWN;
      this.pulse('is-fail', 500);
      this.refresh();
    }
    return ok;
  }

  /** 防壁を解除状態にする */
  unlock(restoreSec: number): void {
    this.state = 'unlocked';
    this.restoreLeft = this.restoreTotal = restoreSec;
    this.pulse('is-success', 600);
    this.refresh();
  }

  /** 成功演出だけ出して待機状態に戻す（頭部用） */
  succeedAndReset(): void {
    this.state = 'locked';
    this.pulse('is-success', 600);
    this.refresh();
  }

  /** 進行中のハッキングを中断 */
  abort(): void {
    if (this.state !== 'hacking') return;
    this.state = 'locked';
    this.refresh();
  }

  /** 初期状態に戻す */
  reset(): void {
    this.state = 'locked';
    this.cooldown = 0;
    this.restoreLeft = this.restoreTotal = 0;
    this.refresh();
  }

  setDisabled(disabled: boolean): void {
    if (this.disabled === disabled) return;
    this.disabled = disabled;
    if (disabled) this.abort();
    this.refresh();
  }

  /** アクセス可能になったことを示す演出（衝撃波） */
  awaken(): void {
    this.el.querySelector('.awaken-fx')?.remove();
    const fx = document.createElement('div');
    fx.className = 'awaken-fx';
    fx.innerHTML = `<span class="wave"></span><span class="wave"></span><span class="wave"></span>`;
    this.el.appendChild(fx);
    window.setTimeout(() => fx.remove(), 1300);
    this.pulse('is-awaken', 900);
  }

  /** 防壁に対応するランプをリングの外周に追加する（頭部用） */
  addLamps(parts: readonly PartDef[]): void {
    const svg = this.el.querySelector('svg')!;
    for (const { id, lampAngle } of parts) {
      if (lampAngle === undefined) continue;
      const [x, y] = polar(LAMP_R, (lampAngle / 360) * TAU);
      const lamp = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      lamp.setAttribute('class', 'lamp');
      lamp.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
      lamp.innerHTML = '<circle class="lamp-socket" r="7.5"/><circle class="lamp-light" r="5"/>';
      svg.appendChild(lamp);
      this.lamps.set(id, lamp);
    }
  }

  /** 防壁ランプの点灯・消灯 */
  setLamp(id: PartDef['id'], on: boolean): void {
    this.lamps.get(id)?.classList.toggle('is-on', on);
  }

  /** 操作を受け付けないことを示す */
  deny(): void {
    this.pulse('is-deny', 400);
  }

  update(dt: number): void {
    if (this.cooldown > 0) this.cooldown -= dt;

    if (this.state === 'hacking') {
      this.angle = (((this.angle + this.speed * dt) % TAU) + TAU) % TAU;
      this.updateMarker();
    } else if (this.state === 'unlocked' && this.restoreTotal > 0) {
      this.restoreLeft -= dt;
      if (this.restoreLeft <= 0) {
        this.state = 'locked';
        this.restoreLeft = 0;
        this.pulse('is-restored', 600);
        this.refresh();
        this.onRestored?.(this);
        return;
      }
      const frac = Math.min(0.9999, this.restoreLeft / this.restoreTotal);
      this.timerArc.setAttribute('d', arcPath(R - 6, 0, frac * TAU));
      this.timerEl.textContent = `${this.restoreLeft.toFixed(1)}s`;
      this.el.classList.toggle('is-warning', this.restoreLeft <= RESTORE_WARNING_SEC);
    }
  }

  private updateMarker(): void {
    this.marker.setAttribute('transform', `rotate(${(this.angle * 180) / Math.PI})`);
  }

  private refresh(): void {
    const c = this.el.classList;
    c.toggle('is-locked', this.state === 'locked');
    c.toggle('is-hacking', this.state === 'hacking');
    c.toggle('is-unlocked', this.state === 'unlocked');
    c.toggle('is-disabled', this.disabled);
    if (this.state !== 'unlocked') {
      c.remove('is-warning');
      this.timerEl.textContent = '';
    }
  }

  private pulse(cls: string, ms: number): void {
    this.el.classList.remove(cls);
    void this.el.offsetWidth; // アニメーションを再始動
    this.el.classList.add(cls);
    window.setTimeout(() => this.el.classList.remove(cls), ms);
  }
}
