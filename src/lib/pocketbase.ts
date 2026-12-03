import PocketBase from 'pocketbase';

export const pb = new PocketBase('https://avitomanager.duckdns.org');
pb.autoCancellation(false);

// Восстановление сессии при старте
export function restoreAuth() {
  const token = localStorage.getItem('pb_auth_avitomanager_users');
  const model = localStorage.getItem('pb_auth_avitomanager_users_model');
  
  if (token && model) {
    try {
      const parsedModel = JSON.parse(model);
      pb.authStore.save(token, parsedModel);
    } catch (e) {
      console.warn('Failed to restore auth session', e);
      localStorage.removeItem('pb_auth_avitomanager_users');
      localStorage.removeItem('pb_auth_avitomanager_users_model');
    }
  }
}

// Сохранение сессии
export function saveAuth() {
  if (pb.authStore.token && pb.authStore.model) {
    localStorage.setItem('pb_auth_avitomanager_users', pb.authStore.token);
    localStorage.setItem('pb_auth_avitomanager_users_model', JSON.stringify(pb.authStore.model));
  } else {
    localStorage.removeItem('pb_auth_avitomanager_users');
    localStorage.removeItem('pb_auth_avitomanager_users_model');
  }
}

// Слушаем изменения auth store
pb.authStore.onChange(() => {
  saveAuth();
});

// Восстанавливаем сессию при загрузке
restoreAuth();
