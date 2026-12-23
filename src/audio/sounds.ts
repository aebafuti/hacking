/**
 * ===================================================================
 *  サウンド設定（ここを書き換えれば音を差し替えられます）
 * ===================================================================
 *  - ファイルは public/audio/ 以下に置き、そこからの相対パスを書く
 *    例) public/audio/se/button08.ogg → 'se/button08.ogg'
 *  - 鳴らしたくない場面は file を null にする
 *  - volume は 0.0 〜 1.0（省略時 1.0）
 *  - 存在しないファイルを指定しても、その音が鳴らないだけでエラーにはならない
 */

/** 全体の音量（0.0 〜 1.0） */
export const VOLUME = {
  master: 1.0,
  se: 1.0,
  bgm: 0.5,
  voice: 1.0,
};

/**
 * ボイスファイルを置くフォルダ（public/audio/ からの相対パス）。
 * どの台詞でどのボイスを鳴らすかは src/data/lines.json の voice で指定する。
 */
export const VOICE_DIR = 'voice/';

/** 効果音 */
export const SE = {
  /** タイトル画面をタップしてゲームを開始したとき */
  gameStart: { file: 'se/button08.ogg', volume: 0.8 },
  /** 各部位にアクセス（ハッキング開始）したとき */
  hackStart: { file: 'se/button08.ogg', volume: 0.7 },
  /** 胴体部位のハッキングに成功したとき */
  hackSuccess: { file: 'se/Thunder8.ogg', volume: 0.8 },
  /** 全ての防壁を解除して頭部にアクセスできるようになったとき */
  allUnlocked: { file: 'se/magic03.ogg', volume: 0.9 },
  /** 頭部のハッキングに成功したとき */
  headHack: { file: 'se/Thunder8.ogg', volume: 1.0 },
  /** ハッキングに失敗したとき */
  hackFail: { file: 'se/Transceiver.ogg', volume: 0.7 },
  /** 防壁が残っているのに頭部にアクセスしようとしたとき */
  headLocked: { file: 'se/Transceiver.ogg', volume: 0.7 },
  /** 防壁が時間経過で閉じた（復旧した）とき */
  barrierRestore: { file: 'se/sound06.ogg', volume: 0.8 },
  /** 洗脳率 100% でクリアしたとき */
  clear: { file: null, volume: 1.0 },
} satisfies Record<string, SoundDef>;

/** BGM */
export const BGM = {
  /** ゲーム中に流れる曲 */
  main: { file: 'bgm/Field_-_Ecumenopolis.ogg', volume: 1.0, loop: true },
} satisfies Record<string, SoundDef>;

// ------------------------------------------------------------------
//  以下は型定義（通常は編集不要）
// ------------------------------------------------------------------

export interface SoundDef {
  /** public/audio/ からの相対パス。null なら無音 */
  file: string | null;
  volume?: number;
  /** BGM のループ再生（既定 true） */
  loop?: boolean;
}

export type SeKey = keyof typeof SE;
export type BgmKey = keyof typeof BGM;
