import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { pb } from '../lib/pocketbase';
import { Listing } from '../types/listing';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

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
    if (!isAuthenticated) { navigate('/'); return; }
    fetchListings();
  }, [isAuthenticated]);

  const fetchListings = async () => {
    try {
      const result = await pb.collection('listings').getList<Listing>(1, 500, { sort: '-updated' });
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
      return { year: newMonth < 0 ? prev.year - 1 : prev.year, month: newMonth < 0 ? 11 : newMonth };
    });
  };

  const nextMonth = () => {
    setCurrentMonth((prev) => {
      const newMonth = prev.month + 1;
      return { year: newMonth > 11 ? prev.year + 1 : prev.year, month: newMonth > 11 ? 0 : newMonth };
    });
  };

  const monthListings = listings.filter((l) => {
    const created = new Date(l.created);
    return created.getFullYear() === currentMonth.year && created.getMonth() === currentMonth.month;
  });

  const published = monthListings.filter((l) => l.status === 'published' || l.status === 'sold');
  const sold = monthListings.filter((l) => l.status === 'sold');
  const totalRevenue = sold.reduce((sum, l) => sum + (l.sold_price || 0), 0);

  // График: по дням месяца — сколько выложено (actual) и сколько запланировано (planned)
  const daysInMonth = new Date(currentMonth.year, currentMonth.month + 1, 0).getDate();
  const chartData = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const actual = monthListings.filter((l) => {
      if (l.status !== 'published' && l.status !== 'sold') return false;
      const d = l.published_at ? new Date(l.published_at) : new Date(l.created);
      return d.getFullYear() === currentMonth.year && d.getMonth() === currentMonth.month && d.getDate() === day;
    }).length;
    const planned = monthListings.filter((l) => {
      if (!l.planned_at) return false;
      const d = new Date(l.planned_at);
      return d.getFullYear() === currentMonth.year && d.getMonth() === currentMonth.month && d.getDate() === day;
    }).length;
    return { day: `${day}`, actual, planned };
  });

  // План на ближайшие 14 дней
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const in14Days = new Date(today);
  in14Days.setDate(in14Days.getDate() + 14);
  const upcoming = listings
    .filter((l) => {
      if (!l.planned_at || l.status !== 'ready') return false;
      const d = new Date(l.planned_at);
      return d >= today && d <= in14Days;
    })
    .sort((a, b) => new Date(a.planned_at!).getTime() - new Date(b.planned_at!).getTime());

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">📊 Статистика и план</h1>

      {/* Переключатель месяцев */}
      <div className="flex items-center justify-center gap-4 mb-8">
        <button onClick={prevMonth} className="btn-secondary text-sm">← Предыдущий</button>
        <h2 className="text-xl font-semibold text-gray-800">
          {monthNames[currentMonth.month]} {currentMonth.year}
        </h2>
        <button onClick={nextMonth} className="btn-secondary text-sm">Следующий →</button>
      </div>

      {/* Карточки */}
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

      {/* График */}
      <div className="card p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">📅 Выкладка по дням</h3>
        <div className="flex items-center gap-4 mb-3 text-xs text-gray-600">
          <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 bg-blue-500 rounded"></span> Выложено</span>
          <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 bg-green-500 rounded"></span> Запланировано</span>
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="day" tick={{ fontSize: 10 }} interval={Math.floor(daysInMonth / 15)} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Legend />
            <Bar dataKey="actual" fill="#3b82f6" name="Выложено" />
            <Bar dataKey="planned" fill="#10b981" name="Запланировано" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* План на 14 дней */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">🗓️ План на ближайшие 14 дней</h3>
        {upcoming.length === 0 ? (
          <p className="text-gray-500 text-center py-8">Нет запланированных публикаций. Нажми «Готово к публикации» и выбери дату.</p>
        ) : (
          <div className="space-y-2">
            {upcoming.map((l) => {
              const d = new Date(l.planned_at!);
              const daysUntil = Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
              return (
                <div
                  key={l.id}
                  onClick={() => navigate(`/listing/${l.id}`)}
                  className="flex items-center justify-between p-3 bg-green-50 rounded-lg hover:bg-green-100 cursor-pointer transition-colors"
                >
                  <div>
                    <p className="font-medium text-gray-900">{l.title}</p>
                    <p className="text-xs text-gray-500">{d.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long' })}</p>
                  </div>
                  <div className="text-right">
                    <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                      daysUntil === 0 ? 'bg-red-100 text-red-700' :
                      daysUntil <= 3 ? 'bg-orange-100 text-orange-700' :
                      'bg-green-100 text-green-700'
                    }`}>
                      {daysUntil === 0 ? '📌 Сегодня' : daysUntil === 1 ? '⏰ Завтра' : `через ${daysUntil} дн.`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
