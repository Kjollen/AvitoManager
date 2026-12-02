# 📋 AvitoManager

Удобное веб-приложение для управления объявлениями на Авито.

## 🚀 Возможности

- ✅ CRUD объявлений (создание, чтение, обновление, удаление)
- ✅ Загрузка множественных фото с автоматическим сжатием на клиенте
- ✅ Управление статусами (Черновик → Готово → Опубликовано)
- ✅ Фильтрация и поиск по названию/категории/статусу
- ✅ Теги с нормализацией и автодополнением
- ✅ Экспорт данных в JSON для скрипта автоматизации
- ✅ Копирование данных в буфер обмена для ручной публикации
- ✅ Мобильный UX: свайпы между фото, адаптивный дизайн

## 🏗️ Стек технологий

- **Frontend**: React 18 + TypeScript + Vite
- **Стилизация**: Tailwind CSS
- **Бэкенд**: PocketBase (порт 8093)
- **Хранилище файлов**: Selectel S3
- **Роутинг**: React Router v6

## 📦 Установка и запуск

```bash
# Установка зависимостей
npm install

# Запуск dev-сервера
npm run dev

# Сборка для продакшена
npm run build

# Предпросмотр сборки
npm run preview
```

## 🔧 Настройка PocketBase

### 1. Коллекция `avitomanager_users` (auth)
Стандартная auth-коллекция PocketBase.

### 2. Коллекция `listings`
| Поле | Тип | Описание |
|------|-----|----------|
| title | text | Название объявления |
| description | text | Описание |
| price | number | Цена |
| category | text | Категория |
| condition | select | Состояние |
| tags | text | Теги через запятую |
| photos | file (multiple) | Массив фото |
| status | select | draft / ready / published |
| notes | text | Внутренние заметки |
| user | relation → avitomanager_users | Автор |

### 3. Access Rules
Все операции: `@request.auth.id != ""`

## 🌐 Деплой

### Nginx конфиг (SPA)
```nginx
server {
    listen 80;
    server_name avitomanager.duckdns.org;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name avitomanager.duckdns.org;

    ssl_certificate /etc/letsencrypt/live/avitomanager.duckdns.org/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/avitomanager.duckdns.org/privkey.pem;

    root /var/www/avitomanager/dist;
    index index.html;

    # SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }

    # PocketBase API
    location /api/ {
        proxy_pass http://127.0.0.1:8093;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # PocketBase Admin
    location /_/ {
        proxy_pass http://127.0.0.1:8093;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### Selectel S3
- Регион: ru-6
- Бакет: `avitomanager-storage`
- В PocketBase: Settings → File storage → Use S3 + Force path-style

## 📱 Структура страниц

| Путь | Описание |
|------|----------|
| `/` | Главная — список объявлений с фильтрами |
| `/listing/:id` | Детальный просмотр/редактирование |
| `/create` | Создание нового объявления |
| `/export` | Экспорт готовых объявлений |
