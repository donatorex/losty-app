export type Species = 'cat' | 'dog';

export type Breed = {
  id: number;
  species: Species;
  name: string;
  sort: number;
  isMixed: boolean;
  isActive: boolean;
};

export type AnimalColor = {
  id: number;
  name: string;
  hex: string;
  sort: number;
  isActive: boolean;
};

type BreedSeed = Omit<Breed, 'isActive'>;

const BREED_SEEDS: readonly BreedSeed[] = [
  { id: 1, species: 'cat', name: 'Беспородная', sort: 1, isMixed: true },
  { id: 2, species: 'cat', name: 'Британская короткошёрстная', sort: 10, isMixed: false },
  { id: 3, species: 'cat', name: 'Шотландская вислоухая', sort: 20, isMixed: false },
  { id: 4, species: 'cat', name: 'Мейн-кун', sort: 30, isMixed: false },
  { id: 5, species: 'cat', name: 'Бенгальская', sort: 40, isMixed: false },
  { id: 6, species: 'cat', name: 'Сфинкс', sort: 50, isMixed: false },
  { id: 7, species: 'cat', name: 'Персидская', sort: 60, isMixed: false },
  { id: 8, species: 'cat', name: 'Сибирская', sort: 70, isMixed: false },
  { id: 9, species: 'cat', name: 'Абиссинская', sort: 80, isMixed: false },
  { id: 10, species: 'cat', name: 'Русская голубая', sort: 90, isMixed: false },
  { id: 11, species: 'cat', name: 'Другая', sort: 200, isMixed: false },
  { id: 12, species: 'dog', name: 'Беспородная', sort: 1, isMixed: true },
  { id: 13, species: 'dog', name: 'Лабрадор-ретривер', sort: 10, isMixed: false },
  { id: 14, species: 'dog', name: 'Немецкая овчарка', sort: 20, isMixed: false },
  { id: 15, species: 'dog', name: 'Хаски', sort: 30, isMixed: false },
  { id: 16, species: 'dog', name: 'Вельш-корги', sort: 40, isMixed: false },
  { id: 17, species: 'dog', name: 'Чихуахуа', sort: 50, isMixed: false },
  { id: 18, species: 'dog', name: 'Кокер-спаниель', sort: 60, isMixed: false },
  { id: 19, species: 'dog', name: 'Той-терьер', sort: 70, isMixed: false },
  { id: 20, species: 'dog', name: 'Мопс', sort: 80, isMixed: false },
  { id: 21, species: 'dog', name: 'Бигль', sort: 90, isMixed: false },
  { id: 22, species: 'dog', name: 'Шпиц', sort: 100, isMixed: false },
  { id: 23, species: 'dog', name: 'Другая', sort: 200, isMixed: false },
];

export const BREEDS: readonly Breed[] = BREED_SEEDS.map((breed) => ({
  ...breed,
  isActive: true,
}));

type ColorSeed = Omit<AnimalColor, 'isActive'>;

const COLOR_SEEDS: readonly ColorSeed[] = [
  { id: 1, name: 'Чёрный', hex: '#1B1A17', sort: 10 },
  { id: 2, name: 'Белый', hex: '#FFFFFF', sort: 20 },
  { id: 3, name: 'Серый', hex: '#b6b2aa', sort: 30 },
  { id: 4, name: 'Голубой', hex: '#8997a0', sort: 40 },
  { id: 5, name: 'Рыжий', hex: '#D97742', sort: 50 },
  { id: 6, name: 'Коричневый', hex: '#794f33', sort: 60 },
  { id: 7, name: 'Бежевый', hex: '#D6B48C', sort: 70 },
  { id: 8, name: 'Палевый', hex: '#f0c78b', sort: 80 },
];

export const ANIMAL_COLORS: readonly AnimalColor[] = COLOR_SEEDS.map((color) => ({
  ...color,
  isActive: true,
}));

const BREED_BY_ID = new Map<number, Breed>(BREEDS.map((breed) => [breed.id, breed]));
const COLOR_BY_ID = new Map<number, AnimalColor>(ANIMAL_COLORS.map((color) => [color.id, color]));

const BREED_COLLATOR = new Intl.Collator('ru', { sensitivity: 'base' });

export type BreedSection = {
  title: string;
  data: Breed[];
};

export function getBreedsBySpecies(species: Species): Breed[] {
  return BREEDS.filter((breed) => breed.species === species && breed.isActive).sort(
    (a, b) => a.sort - b.sort,
  );
}

export function getBreedById(id: number): Breed | undefined {
  return BREED_BY_ID.get(id);
}

export function getColorById(id: number): AnimalColor | undefined {
  return COLOR_BY_ID.get(id);
}

export function getPopularBreeds(species: Species, limit = 6): Breed[] {
  return getBreedsBySpecies(species).slice(0, limit);
}

export function getAlphabeticalBreedSections(species: Species): BreedSection[] {
  const sorted = getBreedsBySpecies(species).sort((a, b) => BREED_COLLATOR.compare(a.name, b.name));
  const sections: BreedSection[] = [];

  for (const breed of sorted) {
    const title = breed.name.charAt(0).toLocaleUpperCase('ru');
    const last = sections[sections.length - 1];

    if (last && last.title === title) {
      last.data.push(breed);
    } else {
      sections.push({ title, data: [breed] });
    }
  }

  return sections;
}

export function normalizeBreedQuery(query: string): string {
  return query.trim().toLocaleLowerCase('ru').replace(/ё/g, 'е');
}

export function searchBreeds(species: Species, query: string): Breed[] {
  const normalized = normalizeBreedQuery(query);
  if (!normalized) return [];

  return getBreedsBySpecies(species)
    .filter((breed) => normalizeBreedQuery(breed.name).includes(normalized))
    .sort((a, b) => BREED_COLLATOR.compare(a.name, b.name));
}
