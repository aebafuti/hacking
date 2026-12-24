import { PARTS } from '@/data/parts';
import { pickLine, type LineKey } from '@/data/lines';
import { HackNode } from '@/hack/HackNode';
import { BaseImage } from '@/ui/BaseImage';
import { BrainwashMeter } from '@/ui/BrainwashMeter';
import { BarrierBadge } from '@/ui/BarrierBadge';
import { DialogueBox } from '@/ui/DialogueBox';
import { ClearOverlay } from '@/ui/ClearOverlay';
import { SoundToggle } from '@/ui/SoundToggle';
import { SparkLayer } from '@/effects/SparkLayer';
import { ScreenFlash } from '@/effects/screenFlash';
import { screenShake } from '@/effects/screenShake';
import type { AudioManager } from '@/audio/AudioManager';
import type { HackDifficulty } from './types';
import { BARRIER_HACK, BARRIER_RESTORE_SEC, BRAINWASH_PER_HACK, HEAD_HACK } from './config';

const COLOR_BARRIER = '#ff4fd8';
const COLOR_HEAD = '#b47bff';

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** ゲーム全体の管理とメインループ */
export class Game {
  private readonly head: HackNode;
  private readonly barriers: HackNode[];
  private readonly nodes: HackNode[];
  private readonly sparks: SparkLayer;
  private readonly flash: ScreenFlash;
  private readonly baseImage: BaseImage;
  private readonly meter: BrainwashMeter;
  private readonly badge: BarrierBadge;
  private readonly dialogue: DialogueBox;
  private readonly clearOverlay: ClearOverlay;

  private active: HackNode | null = null;
  private brainwash = 0;
  private cleared = false;
  private lastTime = 0;

  constructor(
    private readonly stage: HTMLElement,
    private readonly audio: AudioManager,
  ) {
    // レイヤー順：ベース画像 → 円形UI → スパーク → HUD → フラッシュ → クリア画面
    this.baseImage = new BaseImage(stage);
    this.nodes = PARTS.map((def) => new HackNode(stage, def));
    this.head = this.nodes.find((n) => n.def.id === 'head')!;
    this.barriers = this.nodes.filter((n) => n !== this.head);
    this.head.addLamps(this.barriers.map((n) => n.def));
    this.sparks = new SparkLayer(stage);

    this.meter = new BrainwashMeter(stage);
    const h = this.head.def;
    // 円・印・目盛り（半径の約1.18倍まで）に重ならないよう、その外側に置く
    this.badge = new BarrierBadge(stage, h.x, h.y + h.radius * 1.2);
    this.dialogue = new DialogueBox(stage);
    this.flash = new ScreenFlash(stage);
    this.clearOverlay = new ClearOverlay(stage);
    new SoundToggle(stage, audio);

    for (const node of this.barriers) node.onRestored = this.onRestored;

    stage.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('keydown', this.onKeyDown);
  }

  start(): void {
    this.reset();
    this.audio.playBgm('main');
    requestAnimationFrame((t) => {
      this.lastTime = t;
      requestAnimationFrame(this.loop);
    });
  }

  private reset(): void {
    this.active = null;
    this.brainwash = 0;
    this.cleared = false;
    for (const node of this.nodes) node.reset();
    this.meter.set(0);
    this.baseImage.set(0);
    this.dialogue.hide();
    this.audio.stopVoice();
    this.clearOverlay.hide();
    this.updateHeadAccess();
    this.say('start');
  }

  // ------------------------------------------------------------ ループ

  private loop = (now: number): void => {
    const dt = Math.min(0.1, (now - this.lastTime) / 1000);
    this.lastTime = now;
    if (!this.cleared) {
      for (const node of this.nodes) node.update(dt);
    }
    this.sparks.update(dt);
    this.sparks.draw();
    requestAnimationFrame(this.loop);
  };

  // ------------------------------------------------------------ 入力

  private onPointerDown = (e: PointerEvent): void => {
    this.audio.unlock();

    if (this.cleared) {
      if (this.clearOverlay.canDismiss) this.reset();
      return;
    }
    // ハッキング中はどこをクリックしても判定
    if (this.active) {
      this.judgeActive();
      return;
    }
    const el = (e.target as Element).closest<HTMLElement>('.hack-node');
    const node = this.nodes.find((n) => n.el === el);
    if (node) this.tryStart(node);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    e.preventDefault();
    this.audio.unlock();
    if (this.active && !this.cleared) this.judgeActive();
  };

  // ------------------------------------------------------------ ルール

  private tryStart(node: HackNode): void {
    if (node === this.head && node.isDisabled) {
      node.deny();
      this.audio.play('headLocked');
      this.say('headLocked');
      return;
    }
    if (!node.canStart) return;

    node.startHack(this.difficultyFor(node));
    this.active = node;
    this.audio.play('hackStart');
  }

  private difficultyFor(node: HackNode): HackDifficulty {
    if (node !== this.head) return BARRIER_HACK;
    const t = this.brainwash / 100;
    return {
      speed: lerp(HEAD_HACK.speedFrom, HEAD_HACK.speedTo, t),
      arcHalf: lerp(HEAD_HACK.arcHalfFrom, HEAD_HACK.arcHalfTo, t),
    };
  }

  private judgeActive(): void {
    const node = this.active!;
    this.active = null;
    if (node.judge()) {
      this.onHackSuccess(node);
    } else {
      this.audio.play('hackFail');
      this.say('hackFail');
    }
  }

  private onHackSuccess(node: HackNode): void {
    const { x, y, radius } = node.def;

    if (node === this.head) {
      node.succeedAndReset();
      this.brainwash = Math.min(100, this.brainwash + BRAINWASH_PER_HACK);
      this.meter.set(this.brainwash);
      this.baseImage.set(this.brainwash);
      this.sparks.burst(x, y, radius, COLOR_HEAD, 2);
      screenShake(this.stage, 26, 500);
      this.flash.flash('#d9b8ff', 0.55, 380);
      this.audio.play('headHack');

      if (this.brainwash >= 100) {
        this.onClear();
      } else {
        this.say('headHacked');
      }
      return;
    }

    node.unlock(node.def.restoreSec ?? BARRIER_RESTORE_SEC);
    this.sparks.burst(x, y, radius, COLOR_BARRIER, 1);
    screenShake(this.stage, 14, 320);
    this.flash.flash('#ffffff', 0.3, 220);
    this.audio.play('hackSuccess');
    this.updateHeadAccess();
    this.say(this.head.isDisabled ? 'barrierUnlocked' : 'allUnlocked');
  }

  private onRestored = (): void => {
    this.audio.play('barrierRestore');
    this.say('barrierRestored');
    this.updateHeadAccess();
  };

  /** 防壁が全て解除されているときだけ頭部を操作可能にする */
  private updateHeadAccess(): void {
    const unlocked = this.barriers.filter((n) => n.state === 'unlocked').length;
    this.badge.set(unlocked, this.barriers.length);
    for (const n of this.barriers) this.head.setLamp(n.def.id, n.state !== 'unlocked');
    const locked = unlocked < this.barriers.length;
    const wasLocked = this.head.isDisabled;
    // 頭部ハッキング中に防壁が復旧したら中断
    if (locked && this.active === this.head) this.active = null;
    this.head.setDisabled(locked);
    if (wasLocked && !locked) this.onHeadOpened();
  }

  /** 全防壁が解除され、頭部がアクセス可能になった瞬間の演出 */
  private onHeadOpened(): void {
    const { x, y, radius } = this.head.def;
    this.head.awaken();
    this.badge.announce();
    this.sparks.burst(x, y, radius, COLOR_HEAD, 1.5);
    this.flash.flash('#d9b8ff', 0.35, 450);
    this.audio.play('allUnlocked');
  }

  private onClear(): void {
    this.cleared = true;
    this.active?.abort();
    this.active = null;
    this.audio.play('clear');
    this.say('clear');
    window.setTimeout(() => this.clearOverlay.show(), 700);
  }

  // ------------------------------------------------------------ 台詞

  /** 場面と現在の洗脳率に応じた台詞を表示（lines.json で編集） */
  private say(key: LineKey): void {
    const line = pickLine(key, this.brainwash);
    if (!line) return;
    this.dialogue.show(line.text);
    if (line.voice) this.audio.playVoice(line.voice);
    else this.audio.stopVoice(); // 前の台詞のボイスが残らないように
  }
}
