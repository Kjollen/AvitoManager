import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { pb } from '../lib/pocketbase';
import { Listing, CATEGORIES, CONDITIONS, STATUS_OPTIONS } from '../types/listing';
import PhotoUploader from '../components/PhotoUploader';
import TagInput from '../components/TagInput';
import StatusBadge from '../components/StatusBadge';
import PhotoGallery from '../components/PhotoGallery';
import { tagsToString, parseTags, formatPrice, formatDate } from '../lib/utils';

interface ListingPageProps {
  isAuthenticated: boolean;
}

export default function ListingPage({ isAuthenticated }: ListingPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [allTags, setAllTags] = useState<string[]>([]);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<number>(0);
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'draft' | 'ready' | 'published'>('draft');
  const [newPhotos, setNewPhotos] = useState<File[]>([]);
  const [deletePhotoIndices, setDeletePhotoIndices] = useState<number[]>([]);

  useEffect(() => {
    if (id) fetchListing();
    fetchAllTags();
  }, [id]);

  const fetchListing = async () => {
    try {
      const result = await pb.collection('listings').getOne<Listing>(id!, {
        expand: 'user',
      });
      setListing(result);
      populateForm(result);
    } catch (err) {
      console.error('Error fetching listing:', err);
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const fetchAllTags = async () => {
    try {
      const result = await pb.collection('listings').getList(1, 200, {
        filter: `user = "${pb.authStore.model?.id}"`,
      });
      const tagsSet = new Set<string>();
      result.items.forEach((item: any) => {
        if (item.tags) {
          parseTags(item.tags).forEach((t) => tagsSet.add(t));
        }
      });
      setAllTags(Array.from(tagsSet));
    } catch (err) {
      console.error('Error fetching tags:', err);
    }
  };

  const populateForm = (data: Listing) => {
    setTitle(data.title || '');
    setDescription(data.description || '');
    setPrice(data.price || 0);
    setCategory(data.category || '');
    setCondition(data.condition || '');
    setTags(parseTags(data.tags || ''));
    setNotes(data.notes || '');
    setStatus(data.status || 'draft');
  };

  const handleSave = async (newStatus?: 'draft' | 'ready') => {
    if (!id) return;
    const userId = pb.authStore.model?.id;
    if (!userId) {
      alert('Сессия истекла. Войдите заново.');
      navigate('/');
      return;
    }
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('price', String(price));
      formData.append('category', category);
      formData.append('condition', condition);
      formData.append('tags', tagsToString(tags));
      formData.append('notes', notes);
      formData.append('status', newStatus || status);
      // Гарантируем привязку к текущему пользователю (чинит старые пустые записи)
      formData.append('user', userId);
      // Добавляем новые фото
      newPhotos.forEach((file) => {
        formData.append('photos', file);
      });
      // Удаляем отмеченные фото
      deletePhotoIndices.forEach((idx) => {
        if (listing?.photos[idx]) {
          formData.append(`photos-${listing.photos[idx]}`, '');
        }
      });
      const updated = await pb.collection('listings').update<Listing>(id, formData);
      setListing(updated);
      setIsEditing(false);
      setNewPhotos([]);
      setDeletePhotoIndices([]);
    } catch (err: any) {
      console.error('Error saving listing:', err);
      alert('Ошибка сохранения: ' + (err.message || 'Неизвестная ошибка'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    if (!confirm('Удалить объявление? Это действие нельзя отменить.')) return;
    try {
      await pb.collection('listings').delete(id);
      navigate('/');
    } catch (err) {
      console.error('Error deleting listing:', err);
      alert('Ошибка удаления');
    }
  };

  const handleStatusChange = async (newStatus: 'draft' | 'ready' | 'published') => {
    if (!id) return;
    try {
      const updated = await pb.collection('listings').update<Listing>(id, { status: newStatus });
      setListing(updated);
      setStatus(newStatus);
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (!listing) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* Навигация */}
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-1 text-gray-600 hover:text-gray-900 mb-4 transition-colors"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Назад
      </button>

      {/* Галерея */}
      {!isEditing && (
        <div className="mb-6">
          <PhotoGallery photos={listing.photos || []} listingId={listing.id} />
        </div>
      )}

      <div className="card p-6">
        {isEditing ? (
          /* Режим редактирования */
          <div className="space-y-6">
            <PhotoUploader
              value={newPhotos}
              onChange={setNewPhotos}
              existingPhotos={(listing.photos || []).filter((_, idx) => !deletePhotoIndices.includes(idx))}
              listingId={listing.id}
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Название</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-field"
                placeholder="Название объявления"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Описание</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="input-field min-h-[120px]"
                placeholder="Описание объявления"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Цена (₽)</label>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="input-field"
                  min={0}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Категория</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="input-field"
                >
                  <option value="">Выберите...</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Состояние</label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="input-field"
                >
                  <option value="">Выберите...</option>
                  {CONDITIONS.map((cond) => (
                    <option key={cond} value={cond}>{cond}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Теги</label>
              <TagInput value={tags} onChange={setTags} suggestions={allTags} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Заметки (внутренние)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="input-field min-h-[80px]"
                placeholder="Заметки для себя (не отображаются на Авито)"
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => handleSave('draft')}
                disabled={saving}
                className="btn-secondary"
              >
                {saving ? 'Сохранение...' : 'Сохранить черновик'}
              </button>
              <button
                onClick={() => handleSave('ready')}
                disabled={saving}
                className="btn-primary"
              >
                {saving ? 'Сохранение...' : 'Готово к публикации'}
              </button>
              <button
                onClick={() => { setIsEditing(false); populateForm(listing); }}
                className="btn-secondary ml-auto"
              >
                Отмена
              </button>
            </div>
          </div>
        ) : (
          /* Режим просмотра */
          <div>
            <div className="flex items-start justify-between mb-4">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{listing.title}</h1>
                <p className="text-2xl font-bold text-primary-600 mt-1">{formatPrice(listing.price)}</p>
              </div>
              <StatusBadge status={listing.status} />
            </div>

            {/* Мета-информация */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Категория</p>
                <p className="font-medium text-gray-900">{listing.category || '—'}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Состояние</p>
                <p className="font-medium text-gray-900">{listing.condition || '—'}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Создано</p>
                <p className="font-medium text-gray-900 text-sm">{formatDate(listing.created)}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Обновлено</p>
                <p className="font-medium text-gray-900 text-sm">{formatDate(listing.updated)}</p>
              </div>
            </div>

            {/* Описание */}
            <div className="mb-6">
              <h3 className="font-medium text-gray-700 mb-2">Описание</h3>
              <p className="text-gray-900 whitespace-pre-wrap">{listing.description || 'Нет описания'}</p>
            </div>

            {/* Теги */}
            {tags.length > 0 && (
              <div className="mb-6">
                <h3 className="font-medium text-gray-700 mb-2">Теги</h3>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="bg-primary-100 text-primary-800 text-sm px-3 py-1 rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Заметки */}
            {listing.notes && (
              <div className="mb-6">
                <h3 className="font-medium text-gray-700 mb-2">📝 Заметки</h3>
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="text-gray-800 whitespace-pre-wrap">{listing.notes}</p>
                </div>
              </div>
            )}

            {/* Смена статуса */}
            <div className="mb-6">
              <h3 className="font-medium text-gray-700 mb-2">Статус</h3>
              <div className="flex gap-2">
                {STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => handleStatusChange(opt.value as any)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      listing.status === opt.value
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Действия */}
            <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-100">
              <button onClick={() => setIsEditing(true)} className="btn-primary">
                ✏️ Редактировать
              </button>
              <button
                onClick={() => navigate('/export')}
                className="btn-secondary"
              >
                📤 Экспорт
              </button>
              <button onClick={handleDelete} className="btn-danger ml-auto">
                🗑️ Удалить
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
