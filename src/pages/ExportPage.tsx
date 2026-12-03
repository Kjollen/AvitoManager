import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { pb } from '../lib/pocketbase';
import { Listing } from '../types/listing';
import StatusBadge from '../components/StatusBadge';
import { formatPrice, formatDate, tagsToString, parseTags } from '../lib/utils';

interface ExportPageProps {
  isAuthenticated: boolean;
}

export default function ExportPage({ isAuthenticated }: ExportPageProps) {
  const navigate = useNavigate();
  const [readyListings, setReadyListings] = useState<Listing[]>([]);
  const [allListings, setAllListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/');
      return;
    }
    fetchListings();
  }, [isAuthenticated]);

  const fetchListings = async () => {
    try {
      const result = await pb.collection('listings').getList<Listing>(1, 200, {
        filter: `user = "${pb.authStore.model?.id}"`,
        sort: '-updated',
      });
      setAllListings(result.items);
      setReadyListings(result.items.filter((item) => item.status === 'ready') as Listing[]);
    } catch (err) {
      console.error('Error fetching listings:', err);
    } finally {
      setLoading(false);
    }
  };

  // Формирует текст объявления для вставки на Авито
  const getListingText = (listing: Listing): string => {
    const lines = [
      listing.title,
      '',
      listing.description || '',
      '',
      `Цена: ${formatPrice(listing.price)}`,
    ];
    if (listing.category) lines.push(`Категория: ${listing.category}`);
    if (listing.condition) lines.push(`Состояние: ${listing.condition}`);
    if (listing.tags) lines.push(`Теги: ${tagsToString(listing.tags)}`);
    if (listing.notes) lines.push(`Заметки: ${listing.notes}`);
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  };

  // 1. Копировать текст одного объявления
  const copyListingText = async (listing: Listing) => {
    const text = getListingText(listing);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(listing.id);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(listing.id);
      setTimeout(() => setCopied(null), 2000);
    }
  };

  // Копировать тексты всех готовых объявлений
  const copyAllTexts = async () => {
    const text = readyListings.map((l) => getListingText(l)).join('\n\n' + '='.repeat(40) + '\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied('all');
      setTimeout(() => setCopied(null), 2000);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  // 2. Открыть Авито (страница создания объявления)
  const openAvito = () => {
    window.open('https://www.avito.ru/additem', '_blank');
  };

  // 3. Скачать все фото одного объявления
  const downloadAllPhotos = async (listing: Listing) => {
    const photos = listing.photos || [];
    if (photos.length === 0) return;
    setDownloading(listing.id);
    try {
      for (let i = 0; i < photos.length; i++) {
        const photo = photos[i];
        const url = `https://avitomanager.duckdns.org/api/files/listings/${listing.id}/${photo}`;
        const response = await fetch(url);
        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = `${listing.title || 'listing'}_${i + 1}_${photo}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(blobUrl);
        // Небольшая задержка, чтобы браузер не заблокировал множественные скачивания
        if (i < photos.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 300));
        }
      }
    } catch (err) {
      console.error('Download failed:', err);
      alert('Не удалось скачать фото. Разрешите скачивание нескольких файлов в настройках браузера.');
    } finally {
      setDownloading(null);
    }
  };

  const exportAllAsJSON = () => {
    const data = readyListings.map((listing) => ({
      id: listing.id,
      title: listing.title,
      description: listing.description,
      price: listing.price,
      category: listing.category,
      condition: listing.condition,
      tags: parseTags(listing.tags),
      photos: (listing.photos || []).map(
        (photo) => `https://avitomanager.duckdns.org/api/files/listings/${listing.id}/${photo}`
      ),
      notes: listing.notes,
      status: listing.status,
      created: listing.created,
      updated: listing.updated,
    }));
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `avito-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const markAsPublished = async (listing: Listing) => {
    try {
      await pb.collection('listings').update(listing.id, { status: 'published' });
      fetchListings();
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

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">📤 Экспорт объявлений</h1>
          <p className="text-gray-500 mt-1">
            Готовых к публикации:{' '}
            <span className="font-medium text-green-600">{readyListings.length}</span> из{' '}
            <span className="font-medium">{allListings.length}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={copyAllTexts}
            disabled={readyListings.length === 0}
            className="btn-secondary text-sm"
          >
            {copied === 'all' ? '✅ Скопировано!' : '📋 Скопировать все тексты'}
          </button>
          <button
            onClick={openAvito}
            className="btn-primary text-sm"
          >
            🌐 Открыть Авито
          </button>
          <button
            onClick={exportAllAsJSON}
            disabled={readyListings.length === 0}
            className="btn-secondary text-sm"
          >
            💾 Экспорт JSON
          </button>
        </div>
      </div>

      {readyListings.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-gray-500 text-lg mb-2">Нет объявлений, готовых к публикации</p>
          <p className="text-gray-400 text-sm mb-4">
            Отметьте объявления как "Готово к публикации" на странице редактирования
          </p>
          <button onClick={() => navigate('/')} className="btn-primary">
            Перейти к объявлениям
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {readyListings.map((listing) => (
            <div key={listing.id} className="card p-4">
              <div className="flex items-start gap-4">
                {/* Превью фото */}
                <div className="w-20 h-20 flex-shrink-0 bg-gray-100 rounded-lg overflow-hidden">
                  {listing.photos?.[0] ? (
                    <img
                      src={`https://avitomanager.duckdns.org/api/files/listings/${listing.id}/${listing.photos[0]}`}
                      alt={listing.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                </div>
                {/* Контент */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3
                      className="font-medium text-gray-900 truncate cursor-pointer hover:text-primary-600"
                      onClick={() => navigate(`/listing/${listing.id}`)}
                    >
                      {listing.title}
                    </h3>
                    <StatusBadge status={listing.status} />
                  </div>
                  <p className="text-lg font-bold text-gray-900">{formatPrice(listing.price)}</p>
                  <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                    <span>{listing.category}</span>
                    <span>{listing.condition}</span>
                    <span>{listing.photos?.length || 0} фото</span>
                    <span>{formatDate(listing.updated)}</span>
                  </div>
                  {listing.tags && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {parseTags(listing.tags).slice(0, 5).map((tag) => (
                        <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                {/* Действия */}
                <div className="flex flex-col gap-2 flex-shrink-0">
                  <button
                    onClick={() => copyListingText(listing)}
                    className={`text-sm px-3 py-1.5 rounded-lg font-medium transition-colors ${
                      copied === listing.id
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                    title="Скопировать текст для вставки на Авито"
                  >
                    {copied === listing.id ? '✅ OK' : '📋 Текст'}
                  </button>
                  <button
                    onClick={() => downloadAllPhotos(listing)}
                    disabled={downloading === listing.id}
                    className="text-sm px-3 py-1.5 rounded-lg font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors disabled:opacity-50"
                    title="Скачать все фото объявления"
                  >
                    {downloading === listing.id ? '⏳ ...' : '📥 Фото'}
                  </button>
                  <button
                    onClick={() => markAsPublished(listing)}
                    className="text-sm px-3 py-1.5 rounded-lg font-medium bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors"
                  >
                    ✅ Опубликовано
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
