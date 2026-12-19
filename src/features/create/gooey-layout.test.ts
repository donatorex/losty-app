import { describe, expect, it } from '@jest/globals';

import { computeGooeyLayout, computePillMotion, PILL_START_SCALE } from './gooey-layout';

const anchor = { x: 170.5, y: 766, width: 52, height: 52 };

describe('computeGooeyLayout', () => {
  it('matches the 393 design: two 148×48 pills, 16 gap, 16 above the FAB', () => {
    const layout = computeGooeyLayout({ screenWidth: 393, anchor });

    expect(layout.pillWidth).toBe(148);
    expect(layout.pillHeight).toBe(48);
    expect(layout.gap).toBe(16);
    expect(layout.top).toBe(702);
    expect(layout.lost).toEqual({ x: 40.5, y: 702, width: 148, height: 48 });
    expect(layout.found).toEqual({ x: 204.5, y: 702, width: 148, height: 48 });
  });

  it('keeps 148 px pills centered on a 375 screen', () => {
    const layout = computeGooeyLayout({
      screenWidth: 375,
      anchor: { ...anchor, x: 161.5 },
    });

    expect(layout.pillWidth).toBe(148);
    expect(layout.lost.x).toBe(31.5);
    expect(layout.found.x).toBe(195.5);
    expect(layout.found.x + layout.found.width).toBe(343.5);
  });

  it('shrinks pills on a 320 screen and keeps 16 px side margins', () => {
    const layout = computeGooeyLayout({
      screenWidth: 320,
      anchor: { ...anchor, x: 134 },
    });

    expect(layout.pillWidth).toBe(136);
    expect(layout.lost).toEqual({ x: 16, y: 702, width: 136, height: 48 });
    expect(layout.found).toEqual({ x: 168, y: 702, width: 136, height: 48 });
    expect(layout.found.x + layout.found.width).toBe(304);
  });

  it('keeps 16 px side margins below 320 px', () => {
    const layout = computeGooeyLayout({ screenWidth: 280, anchor });

    expect(layout.pillWidth).toBe(116);
    expect(layout.lost.x).toBe(16);
    expect(layout.found.x + layout.found.width).toBe(264);
  });

  it('stays centered on a wider 430 screen', () => {
    const layout = computeGooeyLayout({
      screenWidth: 430,
      anchor: { ...anchor, x: 189 },
    });

    expect(layout.pillWidth).toBe(148);
    expect(layout.lost.x).toBe(59);
    expect(layout.found.x).toBe(223);
  });

  it('anchors the pair 16 px above the rest FAB top', () => {
    const layout = computeGooeyLayout({
      screenWidth: 393,
      anchor: { ...anchor, y: 700 },
    });

    expect(layout.top).toBe(636);
    expect(layout.lost.y).toBe(636);
    expect(layout.found.y).toBe(636);
  });
});

describe('computePillMotion', () => {
  it('starts each 393 pill centered on the FAB at the start scale', () => {
    const layout = computeGooeyLayout({ screenWidth: 393, anchor });

    expect(computePillMotion(anchor, layout.lost)).toEqual({
      offsetX: 82,
      offsetY: 66,
      scale: PILL_START_SCALE,
    });
    expect(computePillMotion(anchor, layout.found)).toEqual({
      offsetX: -82,
      offsetY: 66,
      scale: PILL_START_SCALE,
    });
  });

  it('hides the whole starting pill inside the 52 px FAB', () => {
    const layout = computeGooeyLayout({ screenWidth: 393, anchor });
    const motion = computePillMotion(anchor, layout.lost);
    const startCenterX = layout.lost.x + layout.lost.width / 2 + motion.offsetX;
    const startCenterY = layout.lost.y + layout.lost.height / 2 + motion.offsetY;

    expect(startCenterX).toBe(anchor.x + anchor.width / 2);
    expect(startCenterY).toBe(anchor.y + anchor.height / 2);
    expect(layout.lost.width * motion.scale).toBeLessThanOrEqual(anchor.width);
    expect(layout.lost.height * motion.scale).toBeLessThanOrEqual(anchor.height);
  });

  it('keeps the 320 px pills centered on the FAB too', () => {
    const narrowAnchor = { ...anchor, x: 134 };
    const layout = computeGooeyLayout({ screenWidth: 320, anchor: narrowAnchor });

    expect(computePillMotion(narrowAnchor, layout.lost)).toEqual({
      offsetX: 76,
      offsetY: 66,
      scale: PILL_START_SCALE,
    });
    expect(computePillMotion(narrowAnchor, layout.found)).toEqual({
      offsetX: -76,
      offsetY: 66,
      scale: PILL_START_SCALE,
    });
    expect(layout.lost.width * PILL_START_SCALE).toBeLessThanOrEqual(narrowAnchor.width);
  });
});
