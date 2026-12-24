import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { pb } from '../lib/pocketbase';
import { Listing, CATEGORIES, CONDITIONS, STATUS_OPTIONS } from '../types/listing';
import PhotoUploader from '../components/PhotoUploader';
import TagInput from '../components/TagInput';
import StatusBadge from '../components/StatusBadge';
import PhotoGallery from '../components/PhotoGallery';
import MeasureOverlay from '../components/MeasureOverlay';
import { tagsToString, parseTags, formatPrice, formatDate } from '../lib/utils';

interface ListingPageProps {
  isAuthenticated: boolean;
}

const DAYS_UNTIL_EXPIRY = 30;

export default function ListingPage({ isAuthenticated }: ListingPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [allTags, setAllTags] = useState<string[]>([]);
  const [downloadingVideo, setDownloadingVideo] = useState(false);
  const [showMeasure, setShowMeasure] = useState(false);
  const [showSoldModal, setShowSoldModal] = useState(false);
  const [soldPriceInput, setSoldPriceInput] = useState('');
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [plannedDate, setPlannedDate] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<number>(0);
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [measurements, setMeasurements] = useState('');
  const [status, setStatus] = useState<'draft' | 'ready' | 'published' | 'sold'>('draft');
  const [soldAt, setSoldAt] = useState('');
  const [soldPrice, setSoldPrice] = useState<number>(0);
  const [newPhotos, setNewPhotos] = useState<File[]>([]);
  const [deletePhotoIndices, setDeletePhotoIndices] = useState<number[]>([]);
  const [newVideo, setNewVideo] = useState<File | null>(null);
  const [videoToDelete, setVideoToDelete] = useState(false);

  useEffect(() => {
    if (id) fetchListing();
    fetchAllTags();
  }, [id]);

  const checkExpiry = (rec: Listing): boolean => {
    if (rec.status !== 'published' || !rec.published_at) return false;
    const pubDate = new Date(rec.published_at);
    const now = new Date();
    const diffDays = (now.getTime() - pubDate.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays >= DAYS_UNTIL_EXPIRY;
  };

  const fetchListing = async () => {
    try {
      const result = await pb.collection('listings').getOne<Listing>(id!);

      if (checkExpiry(result)) {
        await pb.collection('listings').update(id!, { status: 'ready', published_at: null });
        result.status = 'ready';
        (result as any).published_at = null;
      }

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
      const result = await pb.collection('listings').getList(1, 200, { sort: '-updated' });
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
    setMeasurements(data.measurements || '');
    setStatus(data.status || 'draft');
    setSoldAt(data.sold_at || '');
    setSoldPrice(data.sold_price || 0);
    setNewVideo(null);
    setVideoToDelete(false);
    setPlannedDate((data as any).planned_at ? new Date((data as any).planned_at).toISOString().split('T')[0] : '');
  };

  const getVideoUrl = (rec: Listing) =>
    `https://avitomanager.duckdns.org/api/files/listings/${rec.id}/${rec.video}`;

  const downloadVideo = async () => {
    if (!listing?.video) return;
    setDownloadingVideo(true);
    try {
      const response = await fetch(getVideoUrl(listing));
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `${listing.title || 'video'}.mp4`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error('Video download failed:', err);
      alert('Не удалось скачать видео.');
    } finally {
      setDownloadingVideo(false);
    }
  };

  const handleSave = async (newStatus?: 'draft' | 'ready' | 'published' | 'sold') => {
    if (!id) return;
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
      formData.append('measurements', measurements);
      formData.append('status', newStatus || status);
      formData.append('sold_price', String(soldPrice));
      if (soldAt) formData.append('sold_at', soldAt);

      const photosToKeep = (listing?.photos || []).filter(
        (_, idx) => !deletePhotoIndices.includes(idx)
      );
      photosToKeep.forEach((photo) => formData.append('photos', photo));
      newPhotos.forEach((file) => formData.append('photos', file));

      if (newVideo) {
        formData.append('video', newVideo);
      } else if (videoToDelete) {
        formData.append('video', '');
      }

      const updated = await pb.collection('listings').update<Listing>(id, formData);
      setListing(updated);
      setIsEditing(false);
      setNewPhotos([]);
      setDeletePhotoIndices([]);
      setNewVideo(null);
      setVideoToDelete(false);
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

  const [showPlanModal, setShowPlanModal] = useState(false);
const [plannedDate, setPlannedDate] = useState('');

const handleStatusChange = async (newStatus: 'draft' | 'ready' | 'published' | 'sold') => {
  if (!id) return;
  // При нажатии "Готово к публикации" — открываем модалку планирования
  if (newStatus === 'ready') {
    const today = new Date().toISOString().split('T')[0];
    setPlannedDate(today);
    setShowPlanModal(true);
    return;
  }
  try {
    const updateData: any = { status: newStatus };
    if (newStatus === 'published') {
      updateData.published_at = new Date().toISOString();
    } else if (newStatus === 'sold') {
      updateData.sold_at = new Date().toISOString();
      updateData.published_at = null;
    } else {
      updateData.published_at = null;
    }
    const updated = await pb.collection('listings').update<Listing>(id, updateData);
    setListing(updated);
    setStatus(newStatus);
    if (newStatus === 'sold') {
      setSoldAt(updated.sold_at || '');
      setShowSoldModal(true);
    }
  } catch (err: any) {
    console.error('Error updating status:', err);
    alert('Ошибка смены статуса: ' + (err.message || 'Неизвестная ошибка'));
  }
};

const handlePlanSave = async () => {
  if (!id || !plannedDate) return;
  try {
    const updated = await pb.collection('listings').update<Listing>(id, {
      status: 'ready',
      planned_at: new Date(plannedDate).toISOString(),
    });
    setListing(updated);
    setStatus('ready');
    setShowPlanModal(false);
  } catch (err: any) {
    console.error('Error saving plan:', err);
    alert('Ошибка сохранения плана: ' + (err.message || 'Неизвестная ошибка'));
  }
};
  const handleSoldPriceSave = async () => {
    if (!id) return;
    try {
      const updated = await pb.collection('listings').update<Listing>(id, {
        sold_price: Number(soldPriceInput) || 0,
      });
      setListing(updated);
      setSoldPrice(Number(soldPriceInput) || 0);
      setShowSoldModal(false);
      setSoldPriceInput('');
    } catch (err: any) {
      console.error('Error saving sold price:', err);
      alert('Ошибка сохранения суммы: ' + (err.message || 'Неизвестная ошибка'));
    }
  };

  const daysLeft = (() => {
    if (!listing || listing.status !== 'published' || !listing.published_at) return null;
    const pubDate = new Date(listing.published_at);
    const now = new Date();
    const diff = Math.ceil(DAYS_UNTIL_EXPIRY - (now.getTime() - pubDate.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  })();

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
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-1 text-gray-600 hover:text-gray-900 mb-4 transition-colors"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Назад
      </button>

      {!isEditing && (
        <div className="mb-6">
          <PhotoGallery photos={listing.photos || []} listingId={listing.id} />
          {listing.photos && listing.photos.length > 0 && (
            <button onClick={() => setShowMeasure(true)} className="btn-secondary mt-2 text-sm">
              📐 Добавить замеры на фото
            </button>
          )}
        </div>
      )}

      {!isEditing && listing.video && (
        <div className="mb-6">
          <h3 className="font-medium text-gray-700 mb-2">🎥 Видео</h3>
          <video
            src={getVideoUrl(listing)}
            controls
            playsInline
            className="w-full rounded-xl bg-black max-h-[400px]"
          />
          <button
            onClick={downloadVideo}
            disabled={downloadingVideo}
            className="btn-secondary mt-2 text-sm"
          >
            {downloadingVideo ? '⏳ Скачивание...' : '⬇️ Скачать видео'}
          </button>
        </div>
      )}

      <div className="card p-6">
        {isEditing ? (
          <div className="space-y-6">
            <PhotoUploader
              value={newPhotos}
              onChange={setNewPhotos}
              existingPhotos={(listing.photos || []).filter((_, idx) => !deletePhotoIndices.includes(idx))}
              listingId={listing.id}
              onRemoveExisting={(idx) => {
                const filteredPhotos = (listing.photos || []).filter((_, i) => !deletePhotoIndices.includes(i));
                const originalIndex = listing.photos?.indexOf(filteredPhotos[idx]);
                if (originalIndex !== undefined && originalIndex !== -1) {
                  setDeletePhotoIndices([...deletePhotoIndices, originalIndex]);
                }
              }}
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Видео</label>
              {listing.video && !newVideo && !videoToDelete && (
                <div className="mb-2">
                  <video src={getVideoUrl(listing)} controls playsInline className="w-full rounded-lg bg-black max-h-[300px]" />
                  <button type="button" onClick={() => setVideoToDelete(true)} className="text-sm text-red-600 hover:text-red-700 mt-1">
                    🗑️ Удалить текущее видео
                  </button>
                </div>
              )}
              {videoToDelete && !newVideo && <p className="text-sm text-gray-500 mb-2">Текущее видео будет удалено при сохранении.</p>}
              {!newVideo ? (
                <label className="cursor-pointer block border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file && file.size <= 50 * 1024 * 1024) { setNewVideo(file); setVideoToDelete(false); }
                      else if (file) alert('Файл слишком большой (макс. 50 МБ)');
                    }}
                    className="hidden"
                  />
                  <p className="text-sm text-gray-600">{listing.video ? '🔄 Заменить видео' : '📹 Загрузить видео (до 50 МБ)'}</p>
                </label>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm text-gray-600">📹 {newVideo.name}</p>
                  <button type="button" onClick={() => setNewVideo(null)} className="text-sm text-red-600 hover:text-red-700">Отменить выбор</button>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Название</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Описание</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="input-field min-h-[120px]" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Цена (₽)</label>
                <input type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} className="input-field" min={0} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Категория</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
                  <option value="">Выберите...</option>
                  {CATEGORIES.map((cat) => (<option key={cat} value={cat}>{cat}</option>))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Состояние</label>
                <select value={condition} onChange={(e) => setCondition(e.target.value)} className="input-field">
                  <option value="">Выберите...</option>
                  {CONDITIONS.map((cond) => (<option key={cond} value={cond}>{cond}</option>))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Теги</label>
              <TagInput value={tags} onChange={setTags} suggestions={allTags} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">📏 Замеры</label>
              <input type="text" value={measurements} onChange={(e) => setMeasurements(e.target.value)}
                className="input-field" placeholder="Длина 66, ПОГ 65, Рукав 67, Плечи 50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Заметки (внутренние)</label>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="input-field min-h-[80px]" />
            </div>

            {/* Поля продажи — показываются только если статус = sold */}
            {status === 'sold' && (
              <div className="border-t border-gray-200 pt-4 space-y-4">
                <h3 className="font-medium text-gray-700">💰 Информация о продаже</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Дата продажи</label>
                    <input type="date" value={soldAt ? soldAt.split('T')[0] : ''}
                      onChange={(e) => setSoldAt(e.target.value ? new Date(e.target.value).toISOString() : '')}
                      className="input-field" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Сумма на руки (₽)</label>
                    <input type="number" value={soldPrice} onChange={(e) => setSoldPrice(Number(e.target.value))}
                      className="input-field" min={0} placeholder="0" />
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button onClick={() => handleSave('draft')} disabled={saving} className="btn-secondary">
                {saving ? 'Сохранение...' : 'Сохранить черновик'}
              </button>
              <button onClick={() => handleSave('ready')} disabled={saving} className="btn-primary">
                {saving ? 'Сохранение...' : 'Готово к публикации'}
              </button>
              <button onClick={() => { setIsEditing(false); populateForm(listing); }} className="btn-secondary ml-auto">Отмена</button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-start justify-between mb-4">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{listing.title}</h1>
                <p className="text-2xl font-bold text-primary-600 mt-1">{formatPrice(listing.price)}</p>
              </div>
              <StatusBadge status={listing.status} />
            </div>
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
            <div className="mb-6">
              <h3 className="font-medium text-gray-700 mb-2">Описание</h3>
              <p className="text-gray-900 whitespace-pre-wrap">{listing.description || 'Нет описания'}</p>
            </div>
            {tags.length > 0 && (
              <div className="mb-6">
                <h3 className="font-medium text-gray-700 mb-2">Теги</h3>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <span key={tag} className="bg-primary-100 text-primary-800 text-sm px-3 py-1 rounded-full">{tag}</span>
                  ))}
                </div>
              </div>
            )}
            {listing.measurements && (
              <div className="mb-6">
                <h3 className="font-medium text-gray-700 mb-2">📏 Замеры</h3>
                <p className="text-gray-900">{listing.measurements}</p>
              </div>
            )}
            {listing.notes && (
              <div className="mb-6">
                <h3 className="font-medium text-gray-700 mb-2">📝 Заметки</h3>
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="text-gray-800 whitespace-pre-wrap">{listing.notes}</p>
                </div>
              </div>
            )}

            {/* Блок продажи */}
            {listing.status === 'sold' && (
              <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
                <h3 className="font-medium text-green-800 mb-2">💰 Продано</h3>
                {listing.sold_at && <p className="text-sm text-green-700">📅 Дата продажи: {formatDate(listing.sold_at)}</p>}
                {listing.sold_price !== undefined && listing.sold_price !== null && (
                  <p className="text-sm text-green-700">💵 Сумма на руки: {formatPrice(listing.sold_price)}</p>
                )}
              </div>
            )}

            <div className="mb-6">
              <h3 className="font-medium text-gray-700 mb-2">Статус</h3>
              <div className="flex flex-wrap gap-2">
                {STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => handleStatusChange(opt.value as any)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      listing.status === opt.value ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {listing.status === 'published' && listing.published_at && (
                <p className={`text-xs mt-2 ${daysLeft !== null && daysLeft <= 7 ? 'text-orange-600 font-medium' : 'text-gray-500'}`}>
                  📅 Опубликовано: {formatDate(listing.published_at)}
                  {' · '}Осталось дней: {daysLeft !== null ? daysLeft : DAYS_UNTIL_EXPIRY}
                  {' · '}После истечения статус автоматически сменится на «Готово к публикации»
                </p>
              )}
                            {listing.status === 'ready' && listing.planned_at && (
                <p className="text-xs mt-2 text-green-600 font-medium">
                  🗓️ Запланировано на: {new Date(listing.planned_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-100">
              <button onClick={() => setIsEditing(true)} className="btn-primary">✏️ Редактировать</button>
              <button onClick={() => navigate('/export')} className="btn-secondary">📤 Экспорт</button>
              <button onClick={handleDelete} className="btn-danger ml-auto">🗑️ Удалить</button>
            </div>
          </div>
        )}
      </div>

      {showMeasure && (
        <MeasureOverlay
          photos={listing.photos || []}
          listingId={listing.id}
          onClose={() => setShowMeasure(false)}
          onSaved={() => { setShowMeasure(false); fetchListing(); }}
        />
      )}
      {/* Модальное окно планирования */}
      {showPlanModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowPlanModal(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-2">🗓️ Запланировать публикацию</h3>
            <p className="text-sm text-gray-600 mb-4">Выбери дату, когда планируешь выложить объявление на Авито. Это поможет следить за ритмом выкладки.</p>
            <input
              type="date"
              value={plannedDate}
              onChange={(e) => setPlannedDate(e.target.value)}
              className="input-field mb-4"
              min={new Date().toISOString().split('T')[0]}
              autoFocus
            />
            <div className="flex gap-2">
              <button onClick={handlePlanSave} className="btn-primary flex-1" disabled={!plannedDate}>Запланировать</button>
              <button onClick={() => setShowPlanModal(false)} className="btn-secondary flex-1">Отмена</button>
            </div>
          </div>
        </div>
      )}
      {/* Модальное окно ввода суммы продажи */}
      {showSoldModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowSoldModal(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-4">💰 Объявление продано!</h3>
            <p className="text-sm text-gray-600 mb-4">Введи сумму, которую ты получила на руки (за вычетом комиссии, доставки и т.д.)</p>
            <input
              type="number"
              value={soldPriceInput}
              onChange={(e) => setSoldPriceInput(e.target.value)}
              className="input-field mb-4"
              placeholder="Сумма в рублях"
              min={0}
              autoFocus
            />
            <div className="flex gap-2">
              <button onClick={handleSoldPriceSave} className="btn-primary flex-1">Сохранить</button>
              <button onClick={() => setShowSoldModal(false)} className="btn-secondary flex-1">Пропустить</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
