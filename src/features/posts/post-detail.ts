import type { ImageSourcePropType } from 'react-native';

import { POST_PHOTOS } from './post-photos';
import { SAMPLE_POSTS } from './sample-posts';
import type { PostSummary } from './sample-posts';

export type PostAuthor = {
  id: string;
  name: string;
  initials: string;
  avatar?: ImageSourcePropType;
};

export type PostContacts = {
  phone?: string;
  whatsapp?: string;
  telegram?: string;
};

export type PostDetail = PostSummary & {
  petName: string | null;
  description: string;
  marks: string | null;
  microchip: string | null;
  rewardKzt: number | null;
  eventTimezone: string;
  photos: ImageSourcePropType[];
  author: PostAuthor;
  contacts: PostContacts;
};

type DetailSeed = {
  petName: string | null;
  description: string;
  marks: string | null;
  microchip: string | null;
  rewardKzt: number | null;
  photoKeys: readonly (keyof typeof POST_PHOTOS)[];
  author: Omit<PostAuthor, 'id'>;
  contacts: PostContacts;
};

const DEMO_CONTACTS = (n: number): PostContacts => {
  const suffix = String(n).padStart(2, '0');

  return {
    phone: `+7 700 000 00 ${suffix}`,
    whatsapp: `770000000${suffix}`,
    telegram: `losty_demo_${suffix}`,
  };
};

const DETAIL_SEEDS: Record<string, DetailSeed> = {
  p1: {
    petName: 'Барсик',
    description:
      'Барсик выскользнул из квартиры вечером, когда открывали дверь курьеру. Пугливый, но откликается на имя и любит лакомства. Обычно прячется под машинами во дворе. Если увидите — не гоняйте, позвоните или напишите, приеду быстро. Вознаграждение гарантирую.',
    marks: 'Белое пятно на груди, без ошейника',
    microchip: null,
    rewardKzt: 50000,
    photoKeys: ['cat2', 'cat1', 'cat3'],
    author: { name: 'Айгуль К.', initials: 'АК' },
    contacts: DEMO_CONTACTS(1),
  },
  p2: {
    petName: null,
    description:
      'Сидел у подъезда и дрожал. Накормили, дали воды, держим дома. Ошейник есть, но без адресника. Пёс спокойный, явно домашний. Ищем хозяев или ответственную передержку.',
    marks: 'Рыжий ошейник, очень дружелюбный',
    microchip: null,
    rewardKzt: null,
    photoKeys: ['dog3', 'dog2'],
    author: { name: 'Ержан М.', initials: 'ЕМ' },
    contacts: DEMO_CONTACTS(2),
  },
  p3: {
    petName: 'Рекс',
    description:
      'Рекс сорвался с поводка в парке и убежал в сторону жилых кварталов. Знает команды, не агрессивный, боится громких звуков. Если увидите — позвоните, не пытайтесь поймать силой. Вознаграждение.',
    marks: 'Тёмная морда, белый кончик хвоста',
    microchip: '985 112 004 738 221',
    rewardKzt: 30000,
    photoKeys: ['dog1', 'dog2', 'dog3'],
    author: { name: 'Динара С.', initials: 'ДС' },
    contacts: DEMO_CONTACTS(3),
  },
  p4: {
    petName: null,
    description:
      'Кошка сидела на подоконнике подъезда, очень худая и ласковая. Похоже, потерялась недавно. Временно держим у себя, ищем хозяев.',
    marks: 'Трёхцветная, белые лапы',
    microchip: null,
    rewardKzt: null,
    photoKeys: ['cat1', 'cat2'],
    author: { name: 'Мария П.', initials: 'МП' },
    contacts: DEMO_CONTACTS(4),
  },
  p5: {
    petName: 'Марсик',
    description:
      'Марсик вышел на балкон и пропал. Очень активный, может уйти далеко. На шее нет ошейника, но есть белое пятно на лапе. Пожалуйста, напишите, если видели.',
    marks: 'Белое пятно на левой лапе, длинная шерсть',
    microchip: null,
    rewardKzt: 25000,
    photoKeys: ['cat3', 'cat1'],
    author: { name: 'Тимур А.', initials: 'ТА' },
    contacts: DEMO_CONTACTS(5),
  },
  p6: {
    petName: null,
    description:
      'Нашли у магазина, сидела у двери и ждала. В ошейнике, но без бирки. Держим дома, ищем хозяев. С другими собаками ладит.',
    marks: 'Светлый ошейник, рыжая шерсть',
    microchip: null,
    rewardKzt: null,
    photoKeys: ['dog2', 'dog3'],
    author: { name: 'Асель Ж.', initials: 'АЖ' },
    contacts: DEMO_CONTACTS(6),
  },
  p7: {
    petName: 'Луна',
    description:
      'Луна испугалась салюта и убежала. Очень пугливая, может прятаться в подвалах. Есть микрочип. Если увидите — не гоняйте, позвоните.',
    marks: 'Голубые глаза, белая грудь',
    microchip: '643 001 002 345 678',
    rewardKzt: 40000,
    photoKeys: ['dog3', 'dog1'],
    author: { name: 'Нурлан Б.', initials: 'НБ' },
    contacts: DEMO_CONTACTS(7),
  },
  p8: {
    petName: null,
    description:
      'Кот сидел на дереве во дворе, сняли. Худой, но спокойный. Ищем хозяев или передержку.',
    marks: 'Серый с белыми лапами',
    microchip: null,
    rewardKzt: null,
    photoKeys: ['cat2'],
    author: { name: 'Ольга В.', initials: 'ОВ' },
    contacts: DEMO_CONTACTS(8),
  },
  p9: {
    petName: 'Мурка',
    description:
      'Мурка не вернулась домой после прогулки. Обычно ходит недалеко. Ласковая, идёт на руки. Если видели — напишите.',
    marks: 'Зелёные глаза, чёрная шерсть',
    microchip: null,
    rewardKzt: 15000,
    photoKeys: ['cat1', 'cat3'],
    author: { name: 'Камила Т.', initials: 'КТ' },
    contacts: DEMO_CONTACTS(9),
  },
  p10: {
    petName: null,
    description:
      'Пёс бегал по дороге, чуть не попал под машину. Поймали, держим у себя. Явно домашний, знает команды. Ищем хозяев.',
    marks: 'Тёмный ошейник, крупный',
    microchip: null,
    rewardKzt: null,
    photoKeys: ['dog1', 'dog2', 'dog3'],
    author: { name: 'Санжар К.', initials: 'СК' },
    contacts: DEMO_CONTACTS(10),
  },
  p11: {
    petName: 'Бублик',
    description:
      'Бублик убежал из двора, когда открыли калитку. Дружелюбный, но может испугаться. Есть микрочип. Вознаграждение.',
    marks: 'Пятнистая спина, синий ошейник',
    microchip: '985 112 009 111 222',
    rewardKzt: 20000,
    photoKeys: ['dog2', 'dog1'],
    author: { name: 'Виктор Л.', initials: 'ВЛ' },
    contacts: DEMO_CONTACTS(11),
  },
  p12: {
    petName: null,
    description:
      'Кошка сидела у подъезда, очень ласковая. Похоже, домашняя. Временно держим, ищем хозяев.',
    marks: 'Белая грудь, пушистый хвост',
    microchip: null,
    rewardKzt: null,
    photoKeys: ['cat3', 'cat1', 'cat2'],
    author: { name: 'Жанна Р.', initials: 'ЖР' },
    contacts: DEMO_CONTACTS(12),
  },
};

export function getPostDetail(id: string): PostDetail | null {
  if (!__DEV__) return null;

  const post = SAMPLE_POSTS.find((item) => item.id === id);
  const seed = DETAIL_SEEDS[id];
  if (!post || !seed) return null;

  const photos = seed.photoKeys.map((key) => POST_PHOTOS[key]);
  const fallbackPhotos = post.photo ? [post.photo] : [];

  return {
    ...post,
    petName: seed.petName,
    description: seed.description,
    marks: seed.marks,
    microchip: seed.microchip,
    rewardKzt: seed.rewardKzt,
    eventTimezone: 'Asia/Almaty',
    photos: photos.length > 0 ? photos : fallbackPhotos,
    author: { ...seed.author, id: `author-${post.id}` },
    contacts: seed.contacts,
  };
}
