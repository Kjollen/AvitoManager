export type ListingStatus = 'draft' | 'ready' | 'published' | 'sold';

export interface Listing {
  id: string;
  title: string;
  description?: string;
  price: number;
  category?: string;
  condition?: string;
  tags?: string;
  photos?: string[];
  video?: string;
  measurements?: string;
  notes?: string;
  status: ListingStatus;
  published_at?: string;
  planned_at?: string;
  sold_at?: string;
  sold_price?: number;
  created: string;
  updated: string;
}

export const STATUS_OPTIONS = [
  { value: 'draft', label: 'Черновик' },
  { value: 'ready', label: 'Готово к публикации' },
  { value: 'published', label: 'Опубликовано' },
  { value: 'sold', label: 'Продано' },
] as const;

export const CATEGORIES = [
  'Одежда',
  'Обувь',
  'Аксессуары',
  'Сумки',
  'Украшения',
  'Часы',
  'Косметика',
  'Парфюмерия',
  'Товары для дома',
  'Товары для кухни',
  'Текстиль',
  'Декор',
  'Электроника',
  'Книги',
  'Игрушки',
  'Спорт',
  'Хобби',
  'Другое',
] as const;

export const CONDITIONS = [
  'Новое',
  'Б/у в отличном состоянии',
  'Б/у в хорошем состоянии',
  'Б/у в удовлетворительном состоянии',
] as const;
