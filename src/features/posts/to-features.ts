import type { Feature, FeatureCollection, Point } from 'geojson';

import type { PostSummary } from './sample-posts';

export type PinProperties = {
  id: string;
  kind: PostSummary['kind'];
  species: PostSummary['species'];
  selected: boolean;
  highlighted: boolean;
};

function hasValidCoordinates(post: PostSummary): boolean {
  return (
    Number.isFinite(post.lng) &&
    Number.isFinite(post.lat) &&
    post.lng >= -180 &&
    post.lng <= 180 &&
    post.lat >= -90 &&
    post.lat <= 90
  );
}

export function postsToFeatureCollection(
  posts: PostSummary[],
  selectedId: string | null = null,
  highlightedId: string | null = null,
): FeatureCollection<Point, PinProperties> {
  const features = posts.filter(hasValidCoordinates).map<Feature<Point, PinProperties>>((post) => ({
    type: 'Feature',
    id: post.id,
    geometry: { type: 'Point', coordinates: [post.lng, post.lat] },
    properties: {
      id: post.id,
      kind: post.kind,
      species: post.species,
      selected: post.id === selectedId,
      highlighted: post.id === highlightedId,
    },
  }));

  return { type: 'FeatureCollection', features };
}
