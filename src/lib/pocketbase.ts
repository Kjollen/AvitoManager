import PocketBase from 'pocketbase';

export const pb = new PocketBase('https://avitomanager.duckdns.org');
pb.autoCancellation(false);

// Восстановление сессии при старте
export function restoreAuth() {
  const token = localStorage.getItem('pb_auth_avitomanager_users');
  if (token) {
    try {
      pb.authStore.loadFromCookie(`pb_auth=${token}`);
    } catch (e) {
      console.warn('Failed to restore auth session', e);
    }
  }
}

// Сохранение сессии
export function saveAuth() {
  if (pb.authStore.token) {
    localStorage.setItem('pb_auth_avitomanager_users', pb.authStore.token);
  } else {
    localStorage.removeItem('pb_auth_avitomanager_users');
  }
}

// Слушаем изменения auth store
pb.authStore.onChange(() => {
  saveAuth();
});

// Восстанавливаем сессию при загрузке
restoreAuth();
