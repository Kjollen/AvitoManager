import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { pb } from '../lib/pocketbase';
import { Listing, CATEGORIES, CONDITIONS } from '../types/listing';
import PhotoUploader from '../components/PhotoUploader';
import TagInput from '../components/TagInput';
import { tagsToString, parseTags } from '../lib/utils';

interface CreatePageProps {
  isAuthenticated: boolean;
}

export default function CreatePage({ isAuthenticated }: CreatePageProps) {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [allTags, setAllTags] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<number>(0);
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [video, setVideo] = useState<File | null>(null);
  const [measurements, setMeasurements] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/');
      return;
    }
    fetchAllTags();
  }, [isAuthenticated]);

  const fetchAllTags = async () => {
    try {
      const result = await pb.collection('listings').getList(1, 200, { sort: '-updated' });
      const tagsSet = new Set<string>();
      result.items.forEach((item) => {
        if (item.tags) {
          parseTags(item.tags as string).forEach((t) => tagsSet.add(t));
        }
      });
      setAllTags(Array.from(tagsSet));
    } catch (err) {
      console.error('Error fetching tags:', err);
    }
  };

  const handleSave = async (status: 'draft' | 'ready') => {
    if (!title.trim()) {
      alert('Введите название объявления');
      return;
    }
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('price', String(price));
      formData.append('category', category);
      formData.append('condition', condition);
      formData.append('tags', tagsToString(tags));
      formData.append('notes', notes.trim());
      formData.append('measurements', measurements.trim());
      formData.append('status', status);
      
      // Фото
      photos.forEach((file) => {
        formData.append('photos', file);
      });
      
      // Видео
      if (video) {
        formData.append('video', video);
      }

      const result = await pb.collection('listings').create(formData);
      navigate(`/listing/${result.id}`);
    } catch (err: any) {
      console.error('Error creating listing:', err);
      alert('Ошибка создания: ' + (err.message || 'Неизвестная ошибка'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Новое объявление</h1>
        <button onClick={() => navigate('/')} className="text-gray-500 hover:text-gray-700">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="card p-6 space-y-6">
        {/* Фото */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Фотографии</label>
          <PhotoUploader value={photos} onChange={setPhotos} />
        </div>

        {/* Видео */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Видео <span className="text-gray-400 font-normal">(до 20 МБ)</span>
          </label>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
            {video ? (
              <div className="space-y-2">
                <p className="text-sm text-gray-600">📹 {video.name}</p>
                <button
                  type="button"
                  onClick={() => setVideo(null)}
                  className="text-sm text-red-600 hover:text-red-700"
                >
                  Удалить
                </button>
              </div>
            ) : (
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept="video/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file && file.size <= 20 * 1024 * 1024) {
                      setVideo(file);
                    } else {
                      alert('Файл слишком большой (макс. 20 МБ) или неверный формат');
                    }
                  }}
                  className="hidden"
                />
                <div className="space-y-1">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  <p className="text-sm text-gray-600">Нажми для загрузки видео</p>
                  <p className="text-xs text-gray-400">MP4, MOV, AVI, WebM до 20 МБ</p>
                </div>
              </label>
            )}
          </div>
        </div>

        {/* Название */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Название <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input-field"
            placeholder="Например: Куртка зимняя мужская"
            required
          />
        </div>

        {/* Описание */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Описание</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="input-field min-h-[150px]"
            placeholder="Подробное описание товара..."
          />
        </div>

        {/* Цена, категория, состояние */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Цена (₽)</label>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className="input-field"
              min={0}
              placeholder="0"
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

        {/* Теги */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Теги</label>
          <TagInput value={tags} onChange={setTags} suggestions={allTags} />
          <p className="text-xs text-gray-400 mt-1">
            Нажмите Enter или запятую для добавления тега
          </p>
        </div>

        {/* Заметки */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            📝 Заметки <span className="text-gray-400 font-normal">(для себя, не для Авито)</span>
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="input-field min-h-[80px]"
            placeholder="Внутренние заметки, ссылки, напоминания..."
          />
        </div>
                {/* Замеры */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">📏 Замеры</label>
          <input type="text" value={measurements} onChange={(e) => setMeasurements(e.target.value)}
            className="input-field" placeholder="Длина 66, ПОГ 65, Рукав 67, Плечи 50" />
        </div>

        {/* Кнопки */}
        <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-100">
          <button
            onClick={() => handleSave('draft')}
            disabled={saving}
            className="btn-secondary flex-1"
          >
            {saving ? 'Сохранение...' : '💾 Сохранить как черновик'}
          </button>
          <button
            onClick={() => handleSave('ready')}
            disabled={saving}
            className="btn-primary flex-1"
          >
            {saving ? 'Сохранение...' : '✅ Готово к публикации'}
          </button>
        </div>
      </div>
    </div>
  );
}
