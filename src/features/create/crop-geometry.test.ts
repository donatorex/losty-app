import { describe, expect, it } from '@jest/globals';

import {
  buildCropActions,
  clampCropOffsets,
  clampCropZoom,
  getCropAspectRatio,
  getCropFrameSize,
  getCropRect,
} from './crop-geometry';

describe('crop geometry', () => {
  describe('getCropAspectRatio', () => {
    it('returns fixed ratios for presets', () => {
      expect(getCropAspectRatio('4:5', 1000, 800)).toBe(0.8);
      expect(getCropAspectRatio('5:4', 800, 1000)).toBe(1.25);
    });

    it('uses the source image ratio for original', () => {
      expect(getCropAspectRatio('original', 1000, 800)).toBe(1.25);
      expect(getCropAspectRatio('original', 800, 1200)).toBeCloseTo(2 / 3, 10);
    });

    it('protects original ratio from zero and invalid sizes', () => {
      expect(getCropAspectRatio('original', 0, 0)).toBe(1);
      expect(getCropAspectRatio('original', -100, 200)).toBeCloseTo(0.005, 10);
      expect(getCropAspectRatio('original', Number.NaN, 200)).toBeCloseTo(0.005, 10);
    });
  });

  describe('getCropFrameSize', () => {
    it('fits 4:5 into the max width', () => {
      expect(
        getCropFrameSize({
          ratio: '4:5',
          imageWidth: 1000,
          imageHeight: 800,
          maxWidth: 345,
          maxHeight: 596,
        }),
      ).toEqual({ width: 345, height: 431.25 });
    });

    it('fits 5:4 into the max width', () => {
      expect(
        getCropFrameSize({
          ratio: '5:4',
          imageWidth: 1000,
          imageHeight: 800,
          maxWidth: 345,
          maxHeight: 596,
        }),
      ).toEqual({ width: 345, height: 276 });
    });

    it('uses the original image ratio', () => {
      expect(
        getCropFrameSize({
          ratio: 'original',
          imageWidth: 1000,
          imageHeight: 800,
          maxWidth: 345,
          maxHeight: 596,
        }),
      ).toEqual({ width: 345, height: 276 });
    });

    it('switches to the max height when width overflows', () => {
      expect(
        getCropFrameSize({
          ratio: 'original',
          imageWidth: 1000,
          imageHeight: 800,
          maxWidth: 500,
          maxHeight: 300,
        }),
      ).toEqual({ width: 375, height: 300 });

      expect(
        getCropFrameSize({
          ratio: '4:5',
          imageWidth: 1000,
          imageHeight: 800,
          maxWidth: 300,
          maxHeight: 300,
        }),
      ).toEqual({ width: 240, height: 300 });
    });

    it('rounds dimensions to two decimals', () => {
      expect(
        getCropFrameSize({
          ratio: 'original',
          imageWidth: 1400,
          imageHeight: 1000,
          maxWidth: 345,
          maxHeight: 596,
        }),
      ).toEqual({ width: 345, height: 246.43 });
    });

    it('returns safe values for invalid inputs', () => {
      expect(
        getCropFrameSize({
          ratio: '4:5',
          imageWidth: 1000,
          imageHeight: 800,
          maxWidth: 0,
          maxHeight: 596,
        }),
      ).toEqual({ width: 0, height: 0 });

      expect(
        getCropFrameSize({
          ratio: '4:5',
          imageWidth: 1000,
          imageHeight: 800,
          maxWidth: 345,
          maxHeight: -10,
        }),
      ).toEqual({ width: 0, height: 0 });

      const fallback = getCropFrameSize({
        ratio: 'original',
        imageWidth: Number.NaN,
        imageHeight: 0,
        maxWidth: 300,
        maxHeight: 300,
      });

      expect(fallback).toEqual({ width: 300, height: 300 });
    });
  });

  describe('clampCropZoom', () => {
    it('clamps into 1..4', () => {
      expect(clampCropZoom(0)).toBe(1);
      expect(clampCropZoom(1)).toBe(1);
      expect(clampCropZoom(2.5)).toBe(2.5);
      expect(clampCropZoom(4)).toBe(4);
      expect(clampCropZoom(10)).toBe(4);
    });

    it('returns a safe value for NaN and infinity', () => {
      expect(clampCropZoom(Number.NaN)).toBe(1);
      expect(clampCropZoom(Number.POSITIVE_INFINITY)).toBe(1);
      expect(clampCropZoom(Number.NEGATIVE_INFINITY)).toBe(1);
    });
  });

  describe('clampCropOffsets', () => {
    const baseInput = {
      frameWidth: 400,
      frameHeight: 500,
      imageWidth: 1000,
      imageHeight: 800,
    };

    it('computes scale, display size and bounds at zoom 1', () => {
      expect(clampCropOffsets({ ...baseInput, zoom: 1, offsetX: 500, offsetY: -30 })).toEqual({
        scale: 0.625,
        displayWidth: 625,
        displayHeight: 500,
        maxX: 112.5,
        maxY: 0,
        offsetX: 112.5,
        offsetY: 0,
      });
    });

    it('clamps offsets at zoom 4', () => {
      expect(clampCropOffsets({ ...baseInput, zoom: 4, offsetX: -5000, offsetY: 5000 })).toEqual({
        scale: 2.5,
        displayWidth: 2500,
        displayHeight: 2000,
        maxX: 1050,
        maxY: 750,
        offsetX: -1050,
        offsetY: 750,
      });
    });

    it('keeps offsets inside bounds for intermediate zoom', () => {
      const view = clampCropOffsets({ ...baseInput, zoom: 2, offsetX: -1000, offsetY: 900 });

      expect(view.scale).toBe(1.25);
      expect(view.offsetX).toBe(-425);
      expect(view.offsetY).toBe(250);
    });

    it('clamps zoom and protects offsets from invalid values', () => {
      const view = clampCropOffsets({
        ...baseInput,
        zoom: 10,
        offsetX: Number.NaN,
        offsetY: Number.POSITIVE_INFINITY,
      });

      expect(view.scale).toBe(2.5);
      expect(view.offsetX).toBe(0);
      expect(view.offsetY).toBe(0);
    });

    it('returns finite zeros when the frame is not measured yet', () => {
      expect(
        clampCropOffsets({
          frameWidth: 0,
          frameHeight: 0,
          imageWidth: 1000,
          imageHeight: 800,
          zoom: 1,
          offsetX: 0,
          offsetY: 0,
        }),
      ).toEqual({
        scale: 0,
        displayWidth: 0,
        displayHeight: 0,
        maxX: 0,
        maxY: 0,
        offsetX: 0,
        offsetY: 0,
      });
    });
  });

  describe('getCropRect', () => {
    it('returns the centered crop at zoom 1', () => {
      expect(
        getCropRect({
          frameWidth: 400,
          frameHeight: 500,
          imageWidth: 1000,
          imageHeight: 800,
          zoom: 1,
          offsetX: 0,
          offsetY: 0,
        }),
      ).toEqual({
        originX: 180,
        originY: 0,
        width: 640,
        height: 800,
        sourceWidth: 1000,
        sourceHeight: 800,
        outputWidth: 640,
        outputHeight: 800,
      });
    });

    it('moves the crop origin with offsets and clamps at image edges', () => {
      expect(
        getCropRect({
          frameWidth: 400,
          frameHeight: 500,
          imageWidth: 1000,
          imageHeight: 800,
          zoom: 1,
          offsetX: 112.5,
          offsetY: 0,
        }),
      ).toMatchObject({ originX: 0, originY: 0, width: 640, height: 800 });

      expect(
        getCropRect({
          frameWidth: 400,
          frameHeight: 500,
          imageWidth: 1000,
          imageHeight: 800,
          zoom: 1,
          offsetX: -112.5,
          offsetY: 0,
        }),
      ).toMatchObject({ originX: 360, originY: 0, width: 640, height: 800 });

      expect(
        getCropRect({
          frameWidth: 400,
          frameHeight: 500,
          imageWidth: 1000,
          imageHeight: 800,
          zoom: 1,
          offsetX: 99999,
          offsetY: -99999,
        }),
      ).toMatchObject({ originX: 0, originY: 0, width: 640, height: 800 });
    });

    it('crops a smaller region at zoom 4', () => {
      expect(
        getCropRect({
          frameWidth: 400,
          frameHeight: 500,
          imageWidth: 1000,
          imageHeight: 800,
          zoom: 4,
          offsetX: 0,
          offsetY: 0,
        }),
      ).toEqual({
        originX: 420,
        originY: 300,
        width: 160,
        height: 200,
        sourceWidth: 1000,
        sourceHeight: 800,
        outputWidth: 160,
        outputHeight: 200,
      });
    });

    it('clamps zoom 4 offsets to the top-left edge', () => {
      expect(
        getCropRect({
          frameWidth: 400,
          frameHeight: 500,
          imageWidth: 1000,
          imageHeight: 800,
          zoom: 4,
          offsetX: 99999,
          offsetY: 99999,
        }),
      ).toMatchObject({ originX: 0, originY: 0, width: 160, height: 200 });
    });

    it('rounds fractional origins and sizes', () => {
      expect(
        getCropRect({
          frameWidth: 401,
          frameHeight: 501,
          imageWidth: 1000,
          imageHeight: 800,
          zoom: 1.37,
          offsetX: 33.3,
          offsetY: -17.7,
        }),
      ).toEqual({
        originX: 227,
        originY: 129,
        width: 467,
        height: 584,
        sourceWidth: 1000,
        sourceHeight: 800,
        outputWidth: 467,
        outputHeight: 584,
      });
    });

    it('keeps the rect inside the source image across extremes', () => {
      const zooms = [1, 1.3, 2, 2.7, 4];
      const offsets = [-5000, -300, 0, 300, 5000];

      for (const zoom of zooms) {
        for (const offsetX of offsets) {
          for (const offsetY of offsets) {
            const rect = getCropRect({
              frameWidth: 375,
              frameHeight: 469,
              imageWidth: 900,
              imageHeight: 1000,
              zoom,
              offsetX,
              offsetY,
            });

            expect(rect.width).toBeGreaterThanOrEqual(1);
            expect(rect.height).toBeGreaterThanOrEqual(1);
            expect(rect.originX).toBeGreaterThanOrEqual(0);
            expect(rect.originY).toBeGreaterThanOrEqual(0);
            expect(rect.originX + rect.width).toBeLessThanOrEqual(rect.sourceWidth);
            expect(rect.originY + rect.height).toBeLessThanOrEqual(rect.sourceHeight);
          }
        }
      }
    });

    it('limits the output to 1200 px and scales both dimensions', () => {
      const rect = getCropRect({
        frameWidth: 700,
        frameHeight: 500,
        imageWidth: 2000,
        imageHeight: 1000,
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
      });

      expect(rect).toEqual({
        originX: 300,
        originY: 0,
        width: 1400,
        height: 1000,
        sourceWidth: 2000,
        sourceHeight: 1000,
        outputWidth: 1200,
        outputHeight: 857,
      });
    });

    it('returns safe finite values for invalid inputs', () => {
      const rect = getCropRect({
        frameWidth: 0,
        frameHeight: 0,
        imageWidth: Number.NaN,
        imageHeight: 0,
        zoom: Number.NaN,
        offsetX: Number.NaN,
        offsetY: Number.NaN,
      });

      for (const value of Object.values(rect)) {
        expect(Number.isFinite(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(0);
      }
      expect(rect).toMatchObject({
        originX: 0,
        originY: 0,
        width: 1,
        height: 1,
        sourceWidth: 1,
        sourceHeight: 1,
        outputWidth: 1,
        outputHeight: 1,
      });
    });
  });

  describe('buildCropActions', () => {
    it('returns only crop when output equals the crop size', () => {
      expect(
        buildCropActions({
          originX: 180,
          originY: 0,
          width: 640,
          height: 800,
          sourceWidth: 1000,
          sourceHeight: 800,
          outputWidth: 640,
          outputHeight: 800,
        }),
      ).toEqual([{ crop: { originX: 180, originY: 0, width: 640, height: 800 } }]);
    });

    it('appends resize when the output was limited', () => {
      expect(
        buildCropActions({
          originX: 300,
          originY: 0,
          width: 1400,
          height: 1000,
          sourceWidth: 2000,
          sourceHeight: 1000,
          outputWidth: 1200,
          outputHeight: 857,
        }),
      ).toEqual([
        { crop: { originX: 300, originY: 0, width: 1400, height: 1000 } },
        { resize: { width: 1200, height: 857 } },
      ]);
    });

    it('appends resize when only one output dimension differs', () => {
      expect(
        buildCropActions({
          originX: 0,
          originY: 0,
          width: 100,
          height: 100,
          sourceWidth: 100,
          sourceHeight: 100,
          outputWidth: 100,
          outputHeight: 99,
        }),
      ).toHaveLength(2);
    });
  });
});
