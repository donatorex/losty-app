export type PostKind = 'lost' | 'found';
export type Species = 'cat' | 'dog';

export type PostSummary = {
  id: string;
  kind: PostKind;
  species: Species;
  lng: number;
  lat: number;
};

export const SAMPLE_POSTS: PostSummary[] = [
  { id: 'p1', kind: 'lost', species: 'cat', lng: 76.9551, lat: 43.2328 },
  { id: 'p2', kind: 'found', species: 'dog', lng: 76.9379, lat: 43.2457 },
  { id: 'p3', kind: 'lost', species: 'dog', lng: 76.9754, lat: 43.2351 },
  { id: 'p4', kind: 'found', species: 'cat', lng: 76.9284, lat: 43.2462 },
  { id: 'p5', kind: 'lost', species: 'cat', lng: 76.9152, lat: 43.2407 },
  { id: 'p6', kind: 'found', species: 'dog', lng: 76.9001, lat: 43.2204 },
  { id: 'p7', kind: 'lost', species: 'dog', lng: 76.9054, lat: 43.2135 },
  { id: 'p8', kind: 'found', species: 'cat', lng: 76.8852, lat: 43.2556 },
  { id: 'p9', kind: 'lost', species: 'cat', lng: 76.9204, lat: 43.2088 },
  { id: 'p10', kind: 'found', species: 'dog', lng: 76.9452, lat: 43.2651 },
  { id: 'p11', kind: 'lost', species: 'dog', lng: 76.9951, lat: 43.2702 },
  { id: 'p12', kind: 'found', species: 'cat', lng: 76.9754, lat: 43.2954 },
];
