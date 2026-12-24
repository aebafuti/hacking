import type { PartDef } from '@/game/types';

/** 部位の配置（base.png 上の座標） */
export const PARTS: readonly PartDef[] = [
  { id: 'head', label: '頭部', x: 540, y: 330, radius: 170 },
  { id: 'chestL', label: '左胸部', x: 170, y: 800, radius: 105, lampAngle: 315 },
  { id: 'chestR', label: '右胸部', x: 925, y: 795, radius: 105, lampAngle: 45 },
  { id: 'hipL', label: '左腰部', x: 415, y: 1040, radius: 105, lampAngle: 225 },
  { id: 'hipR', label: '右腰部', x: 685, y: 1045, radius: 105, lampAngle: 135 },
];
