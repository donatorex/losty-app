export type ProfileData = {
  id: string;
  name: string;
  initials: string;
  bio: string;
  memberSince: string;
};

export const DEMO_SINCE = '2026-09-11';

export const DEMO_ME: ProfileData = {
  id: 'demo-me',
  name: 'Роман К.',
  initials: 'РК',
  bio: 'Помогаю потеряшкам вернуться домой. Алматы.',
  memberSince: DEMO_SINCE,
};
