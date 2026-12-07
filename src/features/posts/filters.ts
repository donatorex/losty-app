import type { PostKind, PostSummary, Species } from './sample-posts';
import { getColorById } from './reference';

export type PostKindFilter = 'all' | PostKind;
export type SpeciesFilter = 'all' | Species;
export type SexFilter = 'all' | 'male' | 'female';

export type PostFilters = {
  kind: PostKindFilter;
  species: SpeciesFilter;
  breedId: number | null;
  colorIds: number[];
  sex: SexFilter;
};

export type FilterGroup = 'species' | 'breed' | 'colors' | 'sex';

export const DEFAULT_FILTERS: PostFilters = {
  kind: 'all',
  species: 'all',
  breedId: null,
  colorIds: [],
  sex: 'all',
};

export function filterPosts(posts: PostSummary[], filters: PostFilters): PostSummary[] {
  return posts.filter((post) => {
    if (filters.kind !== 'all' && post.kind !== filters.kind) return false;
    if (filters.species !== 'all' && post.species !== filters.species) return false;
    if (filters.breedId !== null && post.breedId !== filters.breedId) return false;
    if (filters.sex !== 'all' && post.sex !== filters.sex) return false;

    if (filters.colorIds.length > 0) {
      const hasAnyColor = post.colorIds.some((id) => filters.colorIds.includes(id));
      if (!hasAnyColor) return false;
    }

    return true;
  });
}

export function countActiveFilterGroups(filters: PostFilters): number {
  let count = 0;
  if (filters.species !== 'all') count += 1;
  if (filters.breedId !== null) count += 1;
  if (filters.colorIds.length > 0) count += 1;
  if (filters.sex !== 'all') count += 1;
  return count;
}

export function resetSecondaryFilters(filters: PostFilters): PostFilters {
  return {
    kind: filters.kind,
    species: 'all',
    breedId: null,
    colorIds: [],
    sex: 'all',
  };
}

export function toggleColor(colorIds: number[], id: number): number[] {
  return colorIds.includes(id) ? colorIds.filter((colorId) => colorId !== id) : [...colorIds, id];
}

export function formatColorSummary(colorIds: number[]): string {
  const colors = colorIds
    .map((id) => getColorById(id))
    .filter((color): color is NonNullable<typeof color> => color !== undefined)
    .sort((a, b) => a.sort - b.sort);

  if (colors.length === 0) return '';

  const [first, ...rest] = colors;
  return rest.length > 0 ? `${first.name} +${rest.length}` : first.name;
}

export function pluralizePosts(count: number): string {
  const safe = Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0;
  const mod10 = safe % 10;
  const mod100 = safe % 100;

  let word = 'объявлений';
  if (mod10 === 1 && mod100 !== 11) {
    word = 'объявление';
  } else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    word = 'объявления';
  }

  return `${safe} ${word}`;
}

export function formatResultsCount(count: number): string {
  return `Показать ${pluralizePosts(count)}`;
}
