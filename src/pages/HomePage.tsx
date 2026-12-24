import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { pb } from '../lib/pocketbase';
import { Listing } from '../types/listing';
import ListingCard from '../components/ListingCard';
import FilterBar from '../components/FilterBar';

interface HomePageProps {
  isAuthenticated: boolean;
  onLoginClick: () => void;
}

export default function HomePage({ isAuthenticated, onLoginClick }: HomePageProps) {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const navigate = useNavigate();
  const DAYS_UNTIL_EXPIRY = 30;

  const fetchListings = async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    try {
      // Загружаем все объявления без фильтра по user
      const result = await pb.collection('listings').getList<Listing>(1, 200, {
        sort: '-updated',
      });
      let items = result.items as Listing[];

      // Фильтрация на клиенте (надёжнее, чем PB filter)
      if (statusFilter) {
        items = items.filter((l) => l.status === statusFilter);
      }
      if (categoryFilter) {
        items = items.filter((l) => l.category === categoryFilter);
      }
      if (search) {
        const q = search.toLowerCase();
        items = items.filter(
          (l) =>
            l.title?.toLowerCase().includes(q) ||
            l.description?.toLowerCase().includes(q) ||
            l.tags?.toLowerCase().includes(q)
        );
      }
      setListings(items);
    } catch (err) {
      console.error('Error fetching listings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings();
  }, [isAuthenticated, statusFilter, categoryFilter, search]);

  // Статистика + автоматическая проверка истёкших публикаций
  useEffect(() => {
    const now = new Date();
    const expired = listings.filter((l) => {
      if (l.status !== 'published' || !l.published_at) return false;
      const pubDate = new Date(l.published_at);
      const diffDays = (now.getTime() - pubDate.getTime()) / (1000 * 60 * 60 * 24);
      return diffDays >= DAYS_UNTIL_EXPIRY;
    });
    if (expired.length > 0) {
      expired.forEach(async (l) => {
        try {
          await pb.collection('listings').update(l.id, { status: 'ready', published_at: null });
        } catch (err) { console.error(err); }
      });
      // Перезагружаем список после обновления
      setTimeout(() => fetchListings(), 500);
    }
  }, [listings]);

  const stats = {
    total: listings.length,
    draft: listings.filter((l) => l.status === 'draft').length,
    ready: listings.filter((l) => l.status === 'ready').length,
    published: listings.filter((l) => l.status === 'published').length,
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">📋 AvitoManager</h1>
        <p className="text-gray-600 mb-8 max-w-md mx-auto">
          Удобное управление объявлениями для Авито. Создавайте, редактируйте и экспортируйте объявления.
        </p>
        <button onClick={onLoginClick} className="btn-primary text-lg px-8 py-3">
          Войти или зарегистрироваться
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {/* Заголовок и статистика */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Мои объявления</h1>
          <div className="flex gap-3 mt-1 text-sm text-gray-500">
            <span>Всего: {stats.total}</span>
            <span className="text-yellow-600">Черновики: {stats.draft}</span>
            <span className="text-green-600">Готово: {stats.ready}</span>
            <span className="text-blue-600">Опубликовано: {stats.published}</span>
          </div>
        </div>
        <button
          onClick={() => navigate('/create')}
          className="btn-primary flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Создать
        </button>
      </div>

      {/* Фильтры */}
      <FilterBar
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={setCategoryFilter}
      />

      {/* Список */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        </div>
      ) : listings.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-gray-500 text-lg mb-4">
            {search || statusFilter || categoryFilter ? 'Ничего не найдено' : 'Пока нет объявлений'}
          </p>
          {!search && !statusFilter && !categoryFilter && (
            <button onClick={() => navigate('/create')} className="btn-primary">
              Создать первое объявление
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mt-4">
          {listings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              onClick={() => navigate(`/listing/${listing.id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
