import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { pb } from '../lib/pocketbase';
import { Listing } from '../types/listing';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface StatsPageProps {
  isAuthenticated: boolean;
}

export default function StatsPage({ isAuthenticated }: StatsPageProps) {
  const navigate = useNavigate();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/');
      return;
    }
    fetchListings();
  }, [isAuthenticated]);

  const fetchListings = async () => {
    try {
      const result = await pb.collection('listings').getList<Listing>(1, 200, { sort: '-updated' });
      setListings(result.items);
    } catch (err) {
      console.error('Error fetching listings:', err);
    } finally {
      setLoading(false);
    }
  };

  const monthNames = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
  ];

  const prevMonth = () => {
    setCurrentMonth((prev) => {
      const newMonth = prev.month - 1;
      const newYear = newMonth < 0 ? prev.year - 1 : prev.year;
      const adjustedMonth = newMonth < 0 ? 11 : newMonth;
      return { year: newYear, month: adjustedMonth };
    });
  };

  const nextMonth = () => {
    setCurrentMonth((prev) => {
      const newMonth = prev.month + 1;
      const newYear = newMonth > 11 ? prev.year + 1 : prev.year;
      const adjustedMonth = newMonth > 11 ? 0 : newMonth;
      return { year: newYear, month: adjustedMonth };
    });
  };

  // Фильтруем объявления за выбранный месяц
  const monthListings = listings.filter((l) => {
    const created = new Date(l.created);
    return created.getFullYear() === currentMonth.year && created.getMonth() === currentMonth.month;
  });

  const published = monthListings.filter((l) => l.status === 'published' || l.status === 'sold');
  const sold = monthListings.filter((l) => l.status === 'sold');
  const totalRevenue = sold.reduce((sum, l) => sum + (l.sold_price || 0), 0);

  // График выкладки по дням
  const daysInMonth = new Date(currentMonth.year, currentMonth.month + 1, 0).getDate();
  const chartData = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const count = monthListings.filter((l) => {
      const created = new Date(l.created);
      return created.getDate() === day;
    }).length;
    return { day: `День ${day}`, count };
  });

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">📊 Статистика</h1>

      {/* Переключатель месяцев */}
      <div className="flex items-center justify-center gap-4 mb-8">
        <button onClick={prevMonth} className="btn-secondary text-sm">← Предыдущий</button>
        <h2 className="text-xl font-semibold text-gray-800">
          {monthNames[currentMonth.month]} {currentMonth.year}
        </h2>
        <button onClick={nextMonth} className="btn-secondary text-sm">Следующий →</button>
      </div>

      {/* Карточки со статистикой */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-700 mb-1">📤 Опубликовано</p>
          <p className="text-3xl font-bold text-blue-900">{published.length}</p>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-sm text-green-700 mb-1">💰 Продано</p>
          <p className="text-3xl font-bold text-green-900">{sold.length}</p>
        </div>
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <p className="text-sm text-purple-700 mb-1">💵 Сумма на руки</p>
          <p className="text-3xl font-bold text-purple-900">{totalRevenue.toLocaleString('ru-RU')} ₽</p>
        </div>
      </div>

      {/* График выкладки */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">📅 Выкладка по дням</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="day" tick={{ fontSize: 10 }} interval={2} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" fill="#3b82f6" name="Объявлений" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Список объявлений за месяц */}
      <div className="card p-6 mt-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">📋 Объявления за месяц</h3>
        {monthListings.length === 0 ? (
          <p className="text-gray-500 text-center py-8">Нет объявлений за этот месяц</p>
        ) : (
          <div className="space-y-2">
            {monthListings.map((l) => (
              <div
                key={l.id}
                onClick={() => navigate(`/listing/${l.id}`)}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
              >
                <div>
                  <p className="font-medium text-gray-900">{l.title}</p>
                  <p className="text-xs text-gray-500">{new Date(l.created).toLocaleDateString('ru-RU')}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-700">
                    {l.status === 'sold' ? '💰 Продано' : l.status === 'published' ? '📤 Опубликовано' : '⏳ Черновик'}
                  </p>
                  {l.status === 'sold' && l.sold_price && (
                    <p className="text-xs text-green-600">{l.sold_price.toLocaleString('ru-RU')} ₽</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
