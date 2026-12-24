import rawLines from './lines.json';

/**
 * 台詞の読み込みと選択。台詞そのものは lines.json で編集する。
 */

/** 台詞を出す場面 */
export type LineKey =
  | 'start'
  | 'barrierUnlocked'
  | 'allUnlocked'
  | 'barrierRestored'
  | 'hackFail'
  | 'headLocked'
  | 'headHacked'
  | 'clear';

/** 台詞1つ */
export interface Line {
  /** 本文（改行は \n） */
  text: string;
  /** public/audio/voice/ に置くファイル名（台詞の通し番号を兼ねる）。空ならボイスなし */
  voice?: string;
}

interface LineStage {
  /** この洗脳率(%)以上で使われる */
  min: number;
  lines: Line[];
}

const table = rawLines as unknown as Partial<Record<LineKey, LineStage[]>>;

/** 全台詞 */
function allLines(): Line[] {
  return Object.entries(table)
    .filter(([key]) => !key.startsWith('_'))
    .flatMap(([, stages]) => (stages ?? []).flatMap((s) => s.lines));
}

/** JSON に書かれているボイスファイルの一覧（重複なし）。事前読み込み用 */
export function voiceFiles(): string[] {
  return [...new Set(allLines().map((l) => l.voice).filter((v): v is string => !!v))];
}

/** 指定した場面のボイスファイルの一覧。先に読み込みたいものに使う */
export function voiceFilesOf(key: LineKey): string[] {
  const lines = (table[key] ?? []).flatMap((s) => s.lines);
  return [...new Set(lines.map((l) => l.voice).filter((v): v is string => !!v))];
}

/** 直前に出した台詞（同じ台詞の連続を避ける） */
let lastLine: Line | null = null;

/**
 * 場面と洗脳率に応じた台詞を1つ選ぶ。該当がなければ null。
 */
export function pickLine(key: LineKey, brainwash: number): Line | null {
  const stages = table[key];
  if (!stages?.length) return null;

  // 洗脳率以下で最も大きい min の段階を選ぶ
  let stage: LineStage | undefined;
  for (const s of stages) {
    if (s.min <= brainwash && (!stage || s.min > stage.min)) stage = s;
  }
  if (!stage?.lines.length) return null;

  const candidates = stage.lines.length > 1 ? stage.lines.filter((l) => l !== lastLine) : stage.lines;
  const line = candidates[Math.floor(Math.random() * candidates.length)]!;
  lastLine = line;
  return line;
}

// ボイスファイル名（通し番号）の重複チェック（開発時のみ）
if (import.meta.env.DEV) {
  const seen = new Set<string>();
  for (const { voice } of allLines()) {
    if (!voice) continue;
    if (seen.has(voice)) console.warn(`[lines.json] voice "${voice}" が重複しています`);
    seen.add(voice);
  }
}
