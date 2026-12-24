/** 部位ID */
export type PartId = 'head' | 'chestL' | 'chestR' | 'hipL' | 'hipR';

/** 防壁の状態 */
export type BarrierState = 'locked' | 'hacking' | 'unlocked';

/** 部位の定義（座標はベース画像 1080x1920 上のピクセル） */
export interface PartDef {
  id: PartId;
  label: string;
  x: number;
  y: number;
  radius: number;
  /** 頭部リングの対応ランプの角度（度。0 = 真上、時計回り）。頭部は使わない */
  lampAngle?: number;
  /** 解除後、防壁が復旧するまでの秒数。省略時は config の既定値（頭部は使わない） */
  restoreSec?: number;
}

/** ハッキング1回分の難易度 */
export interface HackDifficulty {
  /** 印の回転速度 (rad/s) */
  speed: number;
  /** 当たり判定の半角 (rad) */
  arcHalf: number;
}
