import type { Member } from "./model";
import type { PanelCore, QaAnswers } from "./qa";

/** 小割 20×30 */
export const KOGARA = { short: 20, long: 30 };
/** 垂木 30×40。小割の成使いの上下桟だけ */
export const TARUKI = { short: 30, long: 40 };
/**
 * LVL とジェルトンの家具用芯。30×45。
 * フラッシュパネルは横使いだけ。成は 30、面巾は 45。
 */
export const CORE_STICK = { short: 30, long: 45 };

const KOGARA_SECTION = {
  label: "小割 20×30",
  short: KOGARA.short,
  long: KOGARA.long,
};

export const PANEL_CORES: Record<
  PanelCore,
  { label: string; short: number; long: number }
> = {
  LVL: { label: "LVL 30×45", short: CORE_STICK.short, long: CORE_STICK.long },
  ジェルトン: {
    label: "ジェルトン 30×45",
    short: CORE_STICK.short,
    long: CORE_STICK.long,
  },
};

export function coreSection(core: PanelCore | "小割" | undefined) {
  if (core === "LVL" || core === "ジェルトン") return PANEL_CORES[core];
  return KOGARA_SECTION;
}

export function coreSei(
  core: PanelCore | "小割" | undefined,
  use: "成使い" | "横使い",
): number {
  const section = coreSection(core);
  return use === "成使い" ? section.long : section.short;
}

export function coreFace(
  core: PanelCore | "小割" | undefined,
  use: "成使い" | "横使い",
): number {
  const section = coreSection(core);
  return use === "成使い" ? section.short : section.long;
}
/** 半生材の横桟（負け側）を計算より短くする */
export const HANSEI_SHORT_MM = 1;
/** 中残の最大間隔 */
export const MAX_NAKA_NOKORI_MM = 450;
export const PANEL_FACE_T_MM = 3;

export function kogaraSei(use: "成使い" | "横使い"): number {
  return coreSei("小割", use);
}

export function kogaraFace(use: "成使い" | "横使い"): number {
  return coreFace("小割", use);
}

export function nakaCount(inner: number, faceW: number, maxGap: number): number {
  if (inner <= 0) return 0;
  for (let n = 0; n < 80; n += 1) {
    const clear = (inner - n * faceW) / (n + 1);
    if (clear <= maxGap) return n;
  }
  return 80;
}

function stick(input: {
  id: string;
  name: string;
  length: number;
  width: number;
  thickness: number;
  materialName: string;
}): Member {
  const thick = input.thickness;
  const keyThick = Number.isInteger(thick) ? String(thick) : thick.toFixed(1);
  return {
    id: input.id,
    name: input.name,
    boxId: "パネル",
    faceId: "top",
    role: "core",
    length: input.length,
    width: input.width,
    thickness: thick,
    construction: "flush",
    materialKey: `${input.materialName} ${keyThick}`,
    qty: 1,
    joint: "straight",
    canRotate: true,
  };
}

function skin(id: string, name: string, length: number, width: number, material: string): Member {
  return {
    id,
    name,
    boxId: "パネル",
    faceId: "top",
    role: "core",
    length: Math.max(length, width),
    width: Math.min(length, width),
    thickness: PANEL_FACE_T_MM,
    construction: "plywood",
    materialKey: `${material} ${PANEL_FACE_T_MM}`,
    qty: 1,
    joint: "t-joint",
    canRotate: true,
  };
}

export function panelMembers(answers: QaAnswers): Member[] {
  const W = answers.width;
  const H = answers.height;
  const flash = answers.product === "フラッシュパネル";
  const core = flash ? (answers.core ?? "LVL") : "小割";
  const section = coreSection(core);
  const use = flash ? "横使い" : (answers.boneUse ?? "成使い");
  const sei = coreSei(core, use);
  const fw = coreFace(core, use);
  const railsTaruki =
    core === "小割" && use === "成使い" && answers.railKind === "上下垂木";
  const railFace = railsTaruki ? TARUKI.long : fw;
  const railName = railsTaruki ? "垂木 30×40" : section.label;
  const tateWin = answers.frameWin !== "横勝ち";
  const coreHansei = core === "小割";
  const railHansei = coreHansei || railsTaruki;
  const railCut = tateWin && railHansei ? HANSEI_SHORT_MM : 0;
  const stileCut = !tateWin && coreHansei ? HANSEI_SHORT_MM : 0;
  const yokoCut = tateWin && coreHansei ? HANSEI_SHORT_MM : 0;
  const naka = nakaCount(W - 2 * fw, fw, MAX_NAKA_NOKORI_MM);
  const yokoCount = answers.nakaRailCount ?? 0;
  const yoko =
    answers.nakaRail === "均等割" && Number.isFinite(yokoCount) && yokoCount >= 1
      ? Math.floor(yokoCount)
      : 0;
  const out: Member[] = [];

  if (tateWin) {
    out.push(
      stick({
        id: "panel-stile-l",
        name: "左縦",
        length: H,
        width: fw,
        thickness: sei,
        materialName: section.label,
      }),
      stick({
        id: "panel-stile-r",
        name: "右縦",
        length: H,
        width: fw,
        thickness: sei,
        materialName: section.label,
      }),
      stick({
        id: "panel-rail-t",
        name: "上桟",
        length: W - 2 * fw - railCut,
        width: railFace,
        thickness: sei,
        materialName: railName,
      }),
      stick({
        id: "panel-rail-b",
        name: "下桟",
        length: W - 2 * fw - railCut,
        width: railFace,
        thickness: sei,
        materialName: railName,
      }),
    );
  } else {
    out.push(
      stick({
        id: "panel-rail-t",
        name: "上桟",
        length: W,
        width: railFace,
        thickness: sei,
        materialName: railName,
      }),
      stick({
        id: "panel-rail-b",
        name: "下桟",
        length: W,
        width: railFace,
        thickness: sei,
        materialName: railName,
      }),
      stick({
        id: "panel-stile-l",
        name: "左縦",
        length: H - 2 * railFace - stileCut,
        width: fw,
        thickness: sei,
        materialName: section.label,
      }),
      stick({
        id: "panel-stile-r",
        name: "右縦",
        length: H - 2 * railFace - stileCut,
        width: fw,
        thickness: sei,
        materialName: section.label,
      }),
    );
  }

  const nakaLen = tateWin ? H - 2 * railFace : H - 2 * railFace - stileCut;
  for (let i = 0; i < naka; i += 1) {
    out.push(
      stick({
        id: `panel-naka-${i}`,
        name: `中骨${i + 1}`,
        length: nakaLen,
        width: fw,
        thickness: sei,
        materialName: section.label,
      }),
    );
  }

  const yokoLen = tateWin ? W - 2 * fw - yokoCut : W;
  for (let i = 0; i < yoko; i += 1) {
    out.push(
      stick({
        id: `panel-yoko-${i}`,
        name: `中桟${i + 1}`,
        length: yokoLen,
        width: fw,
        thickness: sei,
        materialName: section.label,
      }),
    );
  }

  const faceMat = answers.faceMaterial ?? "ラワンベニヤ";
  out.push(skin("panel-face", "面材 表", H, W, faceMat));
  if (answers.sides === "両面") {
    out.push(skin("panel-face-back", "面材 裏", H, W, faceMat));
  }

  return out;
}
