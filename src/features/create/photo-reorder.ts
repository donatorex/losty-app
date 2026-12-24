export const PHOTO_GRID_COLUMNS = 3;
export const PHOTO_GRID_GAP = 8;

export type PhotoGridPoint = {
  x: number;
  y: number;
};

export type PhotoGridGeometry = {
  containerWidth: number;
  tileSize: number;
  gap: number;
  columns: number;
  count: number;
};

export function getPhotoGridTileSize(
  containerWidth: number,
  columns: number = PHOTO_GRID_COLUMNS,
  gap: number = PHOTO_GRID_GAP,
): number {
  if (!Number.isFinite(containerWidth) || containerWidth <= 0 || columns <= 0) return 0;
  const safeGap = Number.isFinite(gap) && gap > 0 ? gap : 0;

  return Math.max(0, (containerWidth - safeGap * (columns - 1)) / columns);
}

export function getPhotoGridSlotCenter(
  index: number,
  geometry: Pick<PhotoGridGeometry, 'tileSize' | 'gap' | 'columns'>,
): PhotoGridPoint {
  'worklet';
  const columns = Math.max(1, Math.floor(geometry.columns));
  const safeIndex = Math.max(0, Math.floor(index));
  const step = geometry.tileSize + Math.max(0, geometry.gap);
  const col = safeIndex % columns;
  const row = Math.floor(safeIndex / columns);

  return {
    x: col * step + geometry.tileSize / 2,
    y: row * step + geometry.tileSize / 2,
  };
}

export function getPhotoGridSlotDelta(
  from: number,
  to: number,
  geometry: Pick<PhotoGridGeometry, 'tileSize' | 'gap' | 'columns'>,
): PhotoGridPoint {
  'worklet';
  const fromCenter = getPhotoGridSlotCenter(from, geometry);
  const toCenter = getPhotoGridSlotCenter(to, geometry);

  return {
    x: toCenter.x - fromCenter.x,
    y: toCenter.y - fromCenter.y,
  };
}

export function clampPhotoTargetIndex(index: number, count: number): number {
  'worklet';
  if (count <= 0 || !Number.isFinite(index)) return 0;

  return Math.max(0, Math.min(count - 1, Math.round(index)));
}

export function getPhotoGridIndexAtPoint(
  point: PhotoGridPoint,
  geometry: PhotoGridGeometry,
): number | null {
  'worklet';
  const { containerWidth, tileSize, gap, count } = geometry;
  const columns = Math.max(1, Math.floor(geometry.columns));

  if (
    count <= 0 ||
    tileSize <= 0 ||
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y) ||
    point.x < 0 ||
    point.y < 0 ||
    (Number.isFinite(containerWidth) && containerWidth > 0 && point.x > containerWidth)
  ) {
    return null;
  }

  const step = tileSize + Math.max(0, gap);
  const col = Math.floor(point.x / step);
  const row = Math.floor(point.y / step);
  if (col < 0 || col >= columns || row < 0) return null;

  const localX = point.x - col * step;
  const localY = point.y - row * step;
  if (localX > tileSize || localY > tileSize) return null;

  const index = row * columns + col;
  return index >= 0 && index < count ? index : null;
}

export function getPhotoGridTargetIndex(
  point: PhotoGridPoint,
  geometry: PhotoGridGeometry,
): number {
  'worklet';
  if (geometry.count <= 0) return 0;
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y) || geometry.tileSize <= 0) return 0;

  let bestIndex = 0;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (let index = 0; index < geometry.count; index += 1) {
    const center = getPhotoGridSlotCenter(index, geometry);
    const dx = point.x - center.x;
    const dy = point.y - center.y;
    const distance = dx * dx + dy * dy;

    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  }

  return clampPhotoTargetIndex(bestIndex, geometry.count);
}

export function movePhotoIds(ids: readonly string[], from: number, to: number): string[] {
  const result = [...ids];

  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from === to ||
    from < 0 ||
    from >= result.length ||
    to < 0 ||
    to >= result.length
  ) {
    return result;
  }

  const [moved] = result.splice(from, 1);
  if (moved === undefined) return result;
  result.splice(to, 0, moved);

  return result;
}

export type PhotoGridEntry = { kind: 'photo'; id: string } | { kind: 'placeholder' };

export function buildPhotoGridEntries(
  ids: readonly string[],
  activeId: string | null,
  target: number,
): PhotoGridEntry[] {
  if (!activeId || !ids.includes(activeId)) {
    return ids.map((id) => ({ kind: 'photo', id }));
  }

  const flowCount = ids.length - 1;
  const safeTarget = Math.max(0, Math.min(flowCount, Math.floor(target)));
  const entries: PhotoGridEntry[] = [];
  let flowIndex = 0;

  for (const id of ids) {
    if (id === activeId) {
      entries.push({ kind: 'photo', id });
      continue;
    }
    if (flowIndex === safeTarget) entries.push({ kind: 'placeholder' });
    entries.push({ kind: 'photo', id });
    flowIndex += 1;
  }

  if (flowIndex === safeTarget) entries.push({ kind: 'placeholder' });
  return entries;
}
