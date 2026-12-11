/**
 * Наборы тестовых данных.
 * Пользователи взяты из официальной документации dummyjson.com/docs/users.
 */

export const USERS = {
  valid: {
    username: 'emilys',
    password: 'emilyspass',
  },
  wrongPassword: {
    username: 'emilys',
    password: 'definitely-not-the-password',
  },
  unknown: {
    username: 'qa_ghost_user',
    password: 'whatever',
  },
} as const;

export const EXPECTED_USER = {
  id: 1,
  username: 'emilys',
  email: 'emily.johnson@x.dummyjson.com',
} as const;
