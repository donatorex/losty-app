export type CropRatio = 'original' | '4:5' | '5:4';

export type CropSize = {
  width: number;
  height: number;
};

export type CropFrameSizeInput = {
  ratio: CropRatio;
  imageWidth: number;
  imageHeight: number;
  maxWidth: number;
  maxHeight: number;
};

export type CropViewInput = {
  frameWidth: number;
  frameHeight: number;
  imageWidth: number;
  imageHeight: number;
  zoom: number;
  offsetX: number;
  offsetY: number;
};

export type CropView = {
  scale: number;
  displayWidth: number;
  displayHeight: number;
  maxX: number;
  maxY: number;
  offsetX: number;
  offsetY: number;
};

export type CropRect = {
  originX: number;
  originY: number;
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
  outputWidth: number;
  outputHeight: number;
};

export type CropAction =
  | { crop: { originX: number; originY: number; width: number; height: number } }
  | { resize: { width: number; height: number } };

export type CropRatioOption = {
  value: CropRatio;
  label: string;
};

export const CROP_RATIO_OPTIONS: readonly CropRatioOption[] = [
  { value: 'original', label: 'Оригинал' },
  { value: '4:5', label: '4:5' },
  { value: '5:4', label: '5:4' },
];

export const MIN_CROP_ZOOM = 1;
export const MAX_CROP_ZOOM = 4;
export const MAX_CROP_OUTPUT = 1200;

function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

function safePositive(value: number, fallback = 1): number {
  return isPositiveFinite(value) ? value : fallback;
}

function safeNonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function roundTo2(value: number): number {
  return Math.round(value * 100) / 100;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  const result = Math.min(max, Math.max(min, value));
  return result === 0 ? 0 : result;
}

export function getCropAspectRatio(
  ratio: CropRatio,
  imageWidth: number,
  imageHeight: number,
): number {
  if (ratio === '4:5') return 4 / 5;
  if (ratio === '5:4') return 5 / 4;
  return safePositive(imageWidth, 1) / safePositive(imageHeight, 1);
}

export function getCropFrameSize(input: CropFrameSizeInput): CropSize {
  const maxWidth = safeNonNegative(input.maxWidth);
  const maxHeight = safeNonNegative(input.maxHeight);
  if (maxWidth <= 0 || maxHeight <= 0) return { width: 0, height: 0 };

  const aspect = getCropAspectRatio(input.ratio, input.imageWidth, input.imageHeight);
  let width = maxWidth;
  let height = width / aspect;
  if (height > maxHeight) {
    height = maxHeight;
    width = height * aspect;
  }

  return { width: roundTo2(width), height: roundTo2(height) };
}

export function clampCropZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return MIN_CROP_ZOOM;
  return Math.min(MAX_CROP_ZOOM, Math.max(MIN_CROP_ZOOM, zoom));
}

export function clampCropOffsets(input: CropViewInput): CropView {
  const frameWidth = safeNonNegative(input.frameWidth);
  const frameHeight = safeNonNegative(input.frameHeight);
  const imageWidth = safePositive(input.imageWidth, 1);
  const imageHeight = safePositive(input.imageHeight, 1);
  const zoom = clampCropZoom(input.zoom);
  const base = Math.max(frameWidth / imageWidth, frameHeight / imageHeight);
  const scale = base * zoom;
  const displayWidth = imageWidth * scale;
  const displayHeight = imageHeight * scale;
  const maxX = Math.max(0, (displayWidth - frameWidth) / 2);
  const maxY = Math.max(0, (displayHeight - frameHeight) / 2);
  const rawOffsetX = Number.isFinite(input.offsetX) ? input.offsetX : 0;
  const rawOffsetY = Number.isFinite(input.offsetY) ? input.offsetY : 0;

  return {
    scale,
    displayWidth,
    displayHeight,
    maxX,
    maxY,
    offsetX: clamp(rawOffsetX, -maxX, maxX),
    offsetY: clamp(rawOffsetY, -maxY, maxY),
  };
}

function buildOutputSize(
  sw: number,
  sh: number,
  width: number,
  height: number,
): { outputWidth: number; outputHeight: number } {
  const largest = Math.max(sw, sh);
  if (largest > MAX_CROP_OUTPUT) {
    const k = MAX_CROP_OUTPUT / largest;
    return {
      outputWidth: Math.max(1, Math.round(sw * k)),
      outputHeight: Math.max(1, Math.round(sh * k)),
    };
  }

  return { outputWidth: width, outputHeight: height };
}

export function getCropRect(input: CropViewInput): CropRect {
  const sourceWidth = Math.max(1, Math.round(safePositive(input.imageWidth, 1)));
  const sourceHeight = Math.max(1, Math.round(safePositive(input.imageHeight, 1)));
  const frameWidth = safeNonNegative(input.frameWidth);
  const frameHeight = safeNonNegative(input.frameHeight);
  const view = clampCropOffsets({
    ...input,
    frameWidth,
    frameHeight,
    imageWidth: sourceWidth,
    imageHeight: sourceHeight,
  });

  if (view.scale <= 0) {
    const output = buildOutputSize(sourceWidth, sourceHeight, sourceWidth, sourceHeight);
    return {
      originX: 0,
      originY: 0,
      width: sourceWidth,
      height: sourceHeight,
      sourceWidth,
      sourceHeight,
      ...output,
    };
  }

  const sw0 = frameWidth / view.scale;
  const sh0 = frameHeight / view.scale;
  const sx = clamp(
    ((view.displayWidth - frameWidth) / 2 - view.offsetX) / view.scale,
    0,
    Math.max(0, sourceWidth - sw0),
  );
  const sy = clamp(
    ((view.displayHeight - frameHeight) / 2 - view.offsetY) / view.scale,
    0,
    Math.max(0, sourceHeight - sh0),
  );
  const sw = Math.min(sourceWidth - sx, sw0);
  const sh = Math.min(sourceHeight - sy, sh0);
  const originX = clamp(Math.round(sx), 0, sourceWidth - 1);
  const originY = clamp(Math.round(sy), 0, sourceHeight - 1);
  let width = Math.max(1, Math.round(sw));
  let height = Math.max(1, Math.round(sh));
  if (originX + width > sourceWidth) width = Math.max(1, sourceWidth - originX);
  if (originY + height > sourceHeight) height = Math.max(1, sourceHeight - originY);

  const output = buildOutputSize(sw, sh, width, height);

  return {
    originX,
    originY,
    width,
    height,
    sourceWidth,
    sourceHeight,
    ...output,
  };
}

export function buildCropActions(rect: CropRect): CropAction[] {
  const actions: CropAction[] = [
    {
      crop: {
        originX: rect.originX,
        originY: rect.originY,
        width: rect.width,
        height: rect.height,
      },
    },
  ];

  if (rect.outputWidth !== rect.width || rect.outputHeight !== rect.height) {
    actions.push({
      resize: { width: rect.outputWidth, height: rect.outputHeight },
    });
  }

  return actions;
}
