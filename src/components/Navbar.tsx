import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { pb } from '../lib/pocketbase';

interface NavbarProps {
  isAuthenticated: boolean;
  onLoginClick: () => void;
  onLogout: () => void;
}

export default function Navbar({ isAuthenticated, onLoginClick, onLogout }: NavbarProps) {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          {/* Лого */}
          <Link to="/" className="flex items-center gap-2">
            <span className="text-xl">📋</span>
            <span className="font-bold text-gray-900 hidden sm:inline">AvitoManager</span>
          </Link>

          {/* Навигация */}
          <div className="flex items-center gap-1">
            <Link
              to="/"
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive('/') ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              Объявления
            </Link>
            <Link
              to="/create"
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive('/create') ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              Создать
            </Link>
            <Link
              to="/export"
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive('/export') ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              Экспорт
            </Link>
          </div>

          {/* Auth */}
          <div>
            {isAuthenticated ? (
              <button
                onClick={onLogout}
                className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                Выйти
              </button>
            ) : (
              <button
                onClick={onLoginClick}
                className="btn-primary text-sm"
              >
                Войти
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
