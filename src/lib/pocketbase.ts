import PocketBase from 'pocketbase';

export const pb = new PocketBase('https://avitomanager.duckdns.org');
pb.autoCancellation(false);

const TOKEN_KEY = 'pb_auth_avitomanager_users';
const MODEL_KEY = 'pb_auth_avitomanager_users_model';

// Восстановление сессии при старте
export function restoreAuth() {
  const token = localStorage.getItem(TOKEN_KEY);
  const model = localStorage.getItem(MODEL_KEY);
  if (token) {
    try {
      pb.authStore.save(token, model ? JSON.parse(model) : null);
    } catch (e) {
      console.warn('Failed to restore auth session', e);
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(MODEL_KEY);
    }
  }
}

// Сохранение сессии
export function saveAuth() {
  if (pb.authStore.isValid && pb.authStore.token) {
    localStorage.setItem(TOKEN_KEY, pb.authStore.token);
    localStorage.setItem(MODEL_KEY, JSON.stringify(pb.authStore.model));
  } else {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(MODEL_KEY);
  }
}

pb.authStore.onChange(() => {
  saveAuth();
});

restoreAuth();
