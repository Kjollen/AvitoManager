import React from 'react';
import { CATEGORIES, STATUS_OPTIONS } from '../types/listing';

interface FilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  categoryFilter: string;
  onCategoryFilterChange: (value: string) => void;
}

export default function FilterBar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  categoryFilter,
  onCategoryFilterChange,
}: FilterBarProps) {
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 space-y-3">
      {/* Поиск */}
      <div className="relative">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Поиск по названию..."
          className="input-field pl-10"
        />
      </div>

      {/* Фильтры */}
      <div className="flex flex-wrap gap-2">
        {/* Статус */}
        <select
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          className="input-field text-sm w-auto flex-1 min-w-[140px]"
        >
          <option value="">Все статусы</option>
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {/* Категория */}
        <select
          value={categoryFilter}
          onChange={(e) => onCategoryFilterChange(e.target.value)}
          className="input-field text-sm w-auto flex-1 min-w-[140px]"
        >
          <option value="">Все категории</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        {/* Сброс */}
        {(search || statusFilter || categoryFilter) && (
          <button
            onClick={() => {
              onSearchChange('');
              onStatusFilterChange('');
              onCategoryFilterChange('');
            }}
            className="btn-secondary text-sm px-3 py-2"
          >
            Сбросить
          </button>
        )}
      </div>
    </div>
  );
}
