const deg = (d: number): number => (d * Math.PI) / 180;

/** ベース画像の解像度。座標系はすべてこれを基準にする */
export const STAGE_WIDTH = 1080;
export const STAGE_HEIGHT = 1920;

/** 頭部ハッキング1回で上昇する洗脳率(%) */
export const BRAINWASH_PER_HACK = 10;

/** 洗脳率(%)が min 以上で表示するベース画像（public/images/）。min の小さい順に並べる */
export const BASE_IMAGES = [
  { min: 50, file: 'base2.png' },
  { min: 70, file: 'base3.png' },
  { min: 100, file: 'base4.png' },
];

/** 防壁が復旧するまでの既定秒数 */
export const BARRIER_RESTORE_SEC = 12;

/** 残り何秒で復旧タイマーを警告表示にするか */
export const RESTORE_WARNING_SEC = 3;

/** ハッキング失敗後、再開できるまでの秒数 */
export const HACK_FAIL_COOLDOWN = 0.6;

/** 胴体部位のハッキング難易度 */
export const BARRIER_HACK = { speed: deg(250), arcHalf: deg(24) };

/** 頭部のハッキング難易度（洗脳率 0% → 100% で補間） */
export const HEAD_HACK = {
  speedFrom: deg(280),
  speedTo: deg(480),
  arcHalfFrom: deg(18),
  arcHalfTo: deg(9),
};
