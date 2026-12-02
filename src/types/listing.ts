export interface Listing {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  condition: string;
  tags: string;
  photos: string[];
  status: 'draft' | 'ready' | 'published';
  notes: string;
  created: string;
  updated: string;
  user: string;
  expand?: {
    user?: {
      id: string;
      email: string;
    };
  };
}

export const CATEGORIES = [
  'Одежда',
  'Обувь',
  'Техника',
  'Дом и сад',
  'Красота и здоровье',
  'Детские товары',
  'Спорт и отдых',
  'Хобби и книги',
  'Транспорт',
  'Недвижимость',
  'Работа',
  'Услуги',
  'Другое',
];

export const CONDITIONS = [
  'Новое',
  'Б/у в отличном состоянии',
  'Б/у в хорошем состоянии',
  'Б/у',
];

export const STATUS_OPTIONS = [
  { value: 'draft', label: 'Черновик' },
  { value: 'ready', label: 'Готово к публикации' },
  { value: 'published', label: 'Опубликовано' },
];
