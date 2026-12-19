export const FAB_DROP = 12;
export const PILL_HEIGHT = 48;
export const PILL_WIDTH = 148;
export const PILL_GAP = 16;
export const PILL_FAB_GAP = 16;
export const SIDE_MARGIN = 16;
export const PILL_START_SCALE = 0.32;

export type FabRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type PillRect = FabRect;

export type GooeyLayout = {
  pillWidth: number;
  pillHeight: number;
  gap: number;
  top: number;
  lost: PillRect;
  found: PillRect;
};

export type PillMotion = {
  offsetX: number;
  offsetY: number;
  scale: number;
};

export function computePillMotion(anchor: FabRect, pill: PillRect): PillMotion {
  const anchorCenterX = anchor.x + anchor.width / 2;
  const anchorCenterY = anchor.y + anchor.height / 2;
  const pillCenterX = pill.x + pill.width / 2;
  const pillCenterY = pill.y + pill.height / 2;

  return {
    offsetX: anchorCenterX - pillCenterX,
    offsetY: anchorCenterY - pillCenterY,
    scale: PILL_START_SCALE,
  };
}

export function computeGooeyLayout({
  screenWidth,
  anchor,
}: {
  screenWidth: number;
  anchor: FabRect;
}): GooeyLayout {
  const availableWidth = Math.max(0, screenWidth - SIDE_MARGIN * 2);
  const maxPillWidth = Math.max(0, Math.floor((availableWidth - PILL_GAP) / 2));
  const pillWidth = Math.min(PILL_WIDTH, maxPillWidth);
  const groupWidth = pillWidth * 2 + PILL_GAP;
  const left = (screenWidth - groupWidth) / 2;
  const top = anchor.y - PILL_FAB_GAP - PILL_HEIGHT;

  return {
    pillWidth,
    pillHeight: PILL_HEIGHT,
    gap: PILL_GAP,
    top,
    lost: { x: left, y: top, width: pillWidth, height: PILL_HEIGHT },
    found: {
      x: left + pillWidth + PILL_GAP,
      y: top,
      width: pillWidth,
      height: PILL_HEIGHT,
    },
  };
}
