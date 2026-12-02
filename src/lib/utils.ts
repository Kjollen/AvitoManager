// Нормализация тега: первая заглавная, остальные строчные
export function normalizeTag(tag: string): string {
  const trimmed = tag.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}

// Парсинг тегов из строки
export function parseTags(tagsString: string): string[] {
  if (!tagsString) return [];
  return tagsString
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
    .map(normalizeTag)
    .filter((t, i, arr) => arr.indexOf(t) === i); // уникальные
}

// Теги в строку
export function tagsToString(tags: string[]): string {
  return tags.map(normalizeTag).join(', ');
}

// Форматирование цены
export function formatPrice(price: number): string {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0,
  }).format(price);
}

// Форматирование даты
export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
