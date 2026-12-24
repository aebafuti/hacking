import { BGM, SE, VOICE_DIR, VOLUME, type BgmKey, type SeKey, type SoundDef } from './sounds';

/**
 * Web Audio API ベースのサウンド管理。
 * 鳴らす音やファイルの割り当ては sounds.ts で設定する。
 * - ファイルが無い／読めない場合は何もせずスキップ
 * - ブラウザの自動再生制限のため、最初のユーザー操作で unlock() を呼ぶ
 *   （それまでに開始した BGM は unlock 後に鳴り始める）
 */
export class AudioManager {
  private readonly ctx = new AudioContext();
  private readonly master = this.ctx.createGain();
  private readonly seBus = this.ctx.createGain();
  private readonly bgmBus = this.ctx.createGain();
  private readonly voiceBus = this.ctx.createGain();
  /** ファイルパス → デコード済みバッファ（同じファイルは1回だけ読む） */
  private readonly buffers = new Map<string, Promise<AudioBuffer | null>>();
  private bgm: { key: BgmKey; source: AudioBufferSourceNode } | null = null;
  private wantedBgm: BgmKey | null = null;
  private voice: AudioBufferSourceNode | null = null;
  /** 再生要求ごとに増やし、読み込み待ちの古いボイスを鳴らさないために使う */
  private voiceRequest = 0;
  private muted = false;

  constructor() {
    this.seBus.connect(this.master);
    this.bgmBus.connect(this.master);
    this.voiceBus.connect(this.master);
    this.master.connect(this.ctx.destination);
    this.setVolume('master', VOLUME.master);
    this.setVolume('se', VOLUME.se);
    this.setVolume('bgm', VOLUME.bgm);
    this.setVolume('voice', VOLUME.voice);
  }

  /**
   * 全サウンドを読み込む。
   * ゲーム開始直後に鳴る音（効果音・BGM・priorityVoices）を先に読み、残りのボイスは後から。
   */
  async loadAll(voiceFiles: readonly string[] = [], priorityVoices: readonly string[] = []): Promise<void> {
    await Promise.all([
      ...Object.values<SoundDef>(SE).map((d) => this.load(d.file)),
      ...Object.values<SoundDef>(BGM).map((d) => this.load(d.file)),
      ...priorityVoices.map((f) => this.load(VOICE_DIR + f, true)),
    ]);
    const voices = await Promise.all(voiceFiles.map((f) => this.load(VOICE_DIR + f, true)));
    const missing = voiceFiles.filter((_, i) => !voices[i]);
    if (missing.length) {
      console.info(`[audio] 未配置のボイス ${missing.length}件（public/audio/${VOICE_DIR}）: ${missing.join(', ')}`);
    }
  }

  private load(file: string | null, quiet = false): Promise<AudioBuffer | null> {
    if (!file) return Promise.resolve(null);
    let p = this.buffers.get(file);
    if (!p) {
      p = this.fetchAndDecode(file, quiet);
      this.buffers.set(file, p);
    }
    return p;
  }

  /** quiet なら未配置でも警告しない（ボイスは loadAll でまとめて通知する） */
  private async fetchAndDecode(file: string, quiet: boolean): Promise<AudioBuffer | null> {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}audio/${encodeURI(file)}`);
      // 開発サーバーは存在しないパスに index.html を返すので弾く
      if (!res.ok || res.headers.get('content-type')?.includes('text/html')) {
        if (!quiet) console.warn(`[audio] 見つかりません: public/audio/${file}`);
        return null;
      }
      return await this.ctx.decodeAudioData(await res.arrayBuffer());
    } catch {
      console.warn(`[audio] 読み込めません: public/audio/${file}`);
      return null;
    }
  }

  /** ユーザー操作時に呼んで AudioContext を有効化する */
  unlock(): void {
    if (this.ctx.state === 'running') return;
    void this.ctx.resume();
    // iOS Safari などは操作中に何か再生しないと有効にならないことがあるため、無音を1つ鳴らす
    const source = this.ctx.createBufferSource();
    source.buffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
    source.connect(this.ctx.destination);
    source.start();
  }

  /** 効果音を鳴らす（未読み込みなら読み込み完了を待って鳴らす） */
  play(key: SeKey, opts: { volume?: number; rate?: number } = {}): void {
    const def: SoundDef = SE[key];
    void this.load(def.file).then((buffer) => {
      if (!buffer) return;
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = opts.rate ?? 1;
      const gain = this.ctx.createGain();
      gain.gain.value = (def.volume ?? 1) * (opts.volume ?? 1);
      source.connect(gain).connect(this.seBus);
      source.start();
    });
  }

  /** BGM を再生（同じ曲が流れていれば何もしない） */
  playBgm(key: BgmKey): void {
    if (this.wantedBgm === key) return;
    this.stopBgm();
    this.wantedBgm = key;
    const def: SoundDef = BGM[key];
    void this.load(def.file).then((buffer) => {
      // 読み込み中に別の曲・停止が指示されたら鳴らさない
      if (!buffer || this.wantedBgm !== key) return;
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = def.loop ?? true;
      const gain = this.ctx.createGain();
      gain.gain.value = def.volume ?? 1;
      source.connect(gain).connect(this.bgmBus);
      source.start();
      this.bgm = { key, source };
    });
  }

  /** ボイスを再生（前のボイスは止める） */
  playVoice(file: string): void {
    this.stopVoice();
    const request = this.voiceRequest;
    void this.load(VOICE_DIR + file, true).then((buffer) => {
      // 読み込み中に次の台詞が来ていたら鳴らさない
      if (!buffer || request !== this.voiceRequest) return;
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(this.voiceBus);
      source.start();
      this.voice = source;
    });
  }

  stopVoice(): void {
    this.voiceRequest++;
    this.voice?.stop();
    this.voice = null;
  }

  stopBgm(): void {
    this.bgm?.source.stop();
    this.bgm = null;
    this.wantedBgm = null;
  }

  get isMuted(): boolean {
    return this.muted;
  }

  /** 全ての音（SE・BGM・ボイス）をまとめて消音／解除する */
  setMuted(muted: boolean): void {
    this.muted = muted;
    // ブツッというノイズを避けるため、短時間でフェードさせる
    this.master.gain.setTargetAtTime(muted ? 0 : VOLUME.master, this.ctx.currentTime, 0.02);
  }

  setVolume(bus: 'master' | 'se' | 'bgm' | 'voice', value: number): void {
    const node = { master: this.master, se: this.seBus, bgm: this.bgmBus, voice: this.voiceBus }[bus];
    node.gain.value = value;
  }
}
