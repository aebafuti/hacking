import { STAGE_HEIGHT, STAGE_WIDTH } from '@/game/config';

interface Point { x: number; y: number }
interface Bolt { from: Point; to: Point; pts: Point[]; life: number; maxLife: number; width: number; color: string }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: string }
interface Ring { x: number; y: number; r: number; maxR: number; life: number; maxLife: number; color: string }
interface Pending { delay: number; x: number; y: number; radius: number; color: string; power: number }

const rand = (min: number, max: number): number => min + Math.random() * (max - min);

/** 稲妻の形を作り直す間隔（秒）。毎フレームより粗くして負荷を下げる */
const REJAG_INTERVAL = 1 / 30;
/** 内部解像度の上限（端末の DPR がこれより高くても描画ピクセル数を増やさない） */
const MAX_DPR = 2;

/** 中点変位法でギザギザの稲妻ラインを作る（out に追記。a は含めず b まで） */
function jagInto(out: Point[], a: Point, b: Point, displace: number, depth: number): void {
  if (depth === 0) {
    out.push(b);
    return;
  }
  const mid = {
    x: (a.x + b.x) / 2 + rand(-displace, displace),
    y: (a.y + b.y) / 2 + rand(-displace, displace),
  };
  jagInto(out, a, mid, displace / 2, depth - 1);
  jagInto(out, mid, b, displace / 2, depth - 1);
}

function jag(a: Point, b: Point, displace: number, depth = 5): Point[] {
  const out: Point[] = [a];
  jagInto(out, a, b, displace, depth);
  return out;
}

/**
 * 電気スパーク演出用のキャンバスレイヤー
 *
 * スマホでの負荷対策：
 * - shadowBlur は使わない（線ごとにガウスぼかしが走り非常に重い）。
 *   太く薄い線を重ねて光のにじみを表現する
 * - キャンバスはステージ座標 1080x1920 のままではなく、実際の表示サイズ × DPR で確保する
 */
export class SparkLayer {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private bolts: Bolt[] = [];
  private particles: Particle[] = [];
  private rings: Ring[] = [];
  private pending: Pending[] = [];
  private scale = 1;
  private dirty = false;
  private rejagTimer = 0;

  constructor(private readonly parent: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'spark-layer';
    this.ctx = this.canvas.getContext('2d')!;
    parent.appendChild(this.canvas);
    this.resize();
    window.addEventListener('resize', this.resize);
  }

  /** 表示サイズに合わせて内部解像度を決める（ステージ座標より大きくはしない） */
  private resize = (): void => {
    const cssWidth = this.parent.clientWidth || STAGE_WIDTH;
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    this.scale = Math.min(1, (cssWidth * dpr) / STAGE_WIDTH);
    this.canvas.width = Math.round(STAGE_WIDTH * this.scale);
    this.canvas.height = Math.round(STAGE_HEIGHT * this.scale);
    this.dirty = true;
  };

  /**
   * 円の縁からスパークを放つ
   * @param power 1 = 通常。大きいほど派手（頭部用）
   */
  burst(x: number, y: number, radius: number, color: string, power = 1): void {
    this.rings.push({ x, y, r: radius, maxR: radius * (1.6 + power * 0.3), life: 0.45, maxLife: 0.45, color });

    // 外向きの稲妻
    const boltCount = Math.round(7 * power);
    for (let i = 0; i < boltCount; i++) {
      const a = rand(0, Math.PI * 2);
      const from = { x: x + Math.cos(a) * radius, y: y + Math.sin(a) * radius };
      const len = rand(70, 190) * Math.sqrt(power);
      const da = a + rand(-0.5, 0.5);
      const to = { x: from.x + Math.cos(da) * len, y: from.y + Math.sin(da) * len };
      this.addBolt(from, to, color, rand(0.15, 0.35));
    }
    // 円周上を這う稲妻
    for (let i = 0; i < 3 * power; i++) {
      const a0 = rand(0, Math.PI * 2);
      const a1 = a0 + rand(0.6, 1.4);
      const from = { x: x + Math.cos(a0) * radius, y: y + Math.sin(a0) * radius };
      const to = { x: x + Math.cos(a1) * radius, y: y + Math.sin(a1) * radius };
      this.addBolt(from, to, '#ffffff', rand(0.1, 0.25));
    }
    // 火花
    const particleCount = Math.round(28 * power);
    for (let i = 0; i < particleCount; i++) {
      const a = rand(0, Math.PI * 2);
      const speed = rand(250, 900) * Math.sqrt(power);
      const life = rand(0.25, 0.6);
      this.particles.push({
        x: x + Math.cos(a) * radius,
        y: y + Math.sin(a) * radius,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life,
        maxLife: life,
        color: Math.random() < 0.5 ? '#ffffff' : color,
      });
    }
    // 強い演出では余韻のパチパチを追加
    if (power > 1) {
      for (let i = 1; i <= 4; i++) {
        this.pending.push({ delay: i * 0.12, x, y, radius, color, power: 0.4 });
      }
    }
  }

  private addBolt(from: Point, to: Point, color: string, life: number): void {
    const len = Math.hypot(to.x - from.x, to.y - from.y);
    this.bolts.push({ from, to, pts: jag(from, to, len * 0.3), life, maxLife: life, width: rand(2, 4.5), color });
  }

  update(dt: number): void {
    if (this.pending.length) {
      for (const p of this.pending) p.delay -= dt;
      const ready = this.pending.filter((p) => p.delay <= 0);
      this.pending = this.pending.filter((p) => p.delay > 0);
      for (const p of ready) this.burst(p.x, p.y, p.radius, p.color, p.power);
    }

    // 形を変えてチラつかせる（一定間隔ごと）
    this.rejagTimer -= dt;
    const rejag = this.rejagTimer <= 0;
    if (rejag) this.rejagTimer = REJAG_INTERVAL;
    for (const b of this.bolts) {
      b.life -= dt;
      if (rejag && Math.random() < 0.6) {
        const len = Math.hypot(b.to.x - b.from.x, b.to.y - b.from.y);
        b.pts = jag(b.from, b.to, len * 0.3);
      }
    }
    this.bolts = this.bolts.filter((b) => b.life > 0);

    const drag = Math.exp(-6 * dt);
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= drag;
      p.vy *= drag;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter((r) => r.life > 0);
  }

  draw(): void {
    const ctx = this.ctx;
    const empty = !this.bolts.length && !this.particles.length && !this.rings.length;
    // 何も描いていない状態が続くときは消去もしない
    if (empty && !this.dirty) return;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.dirty = !empty;
    if (empty) return;

    ctx.save();
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const r of this.rings) {
      const t = 1 - r.life / r.maxLife;
      const a = (1 - t) * 0.8;
      const w = 6 * (1 - t) + 1;
      ctx.strokeStyle = r.color;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r + (r.maxR - r.r) * (1 - (1 - t) ** 3), 0, Math.PI * 2);
      // にじみ → 本体
      ctx.globalAlpha = a * 0.25;
      ctx.lineWidth = w + 18;
      ctx.stroke();
      ctx.globalAlpha = a;
      ctx.lineWidth = w;
      ctx.stroke();
    }

    for (const b of this.bolts) {
      const alpha = Math.min(1, (b.life / b.maxLife) * 1.5);
      ctx.beginPath();
      ctx.moveTo(b.from.x, b.from.y);
      for (const p of b.pts) ctx.lineTo(p.x, p.y);
      // 外側のにじみ（shadowBlur の代わり）
      ctx.strokeStyle = b.color;
      ctx.globalAlpha = alpha * 0.18;
      ctx.lineWidth = b.width * 7;
      ctx.stroke();
      // 外側の光
      ctx.globalAlpha = alpha * 0.7;
      ctx.lineWidth = b.width * 2.2;
      ctx.stroke();
      // 白い芯
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = b.width * 0.6;
      ctx.stroke();
    }

    for (const p of this.particles) {
      ctx.globalAlpha = p.life / p.maxLife;
      ctx.strokeStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025);
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    ctx.restore();
  }
}
