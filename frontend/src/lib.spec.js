import { describe, expect, it } from 'vitest';
import { formatTimer, initials, slotKey, slotLabel, validateAccount } from './lib.js';

describe('lib', () => {
  it('slotLabel переводит слот в читаемый вид', () => {
    expect(slotLabel('Mon-18')).toBe('Пн 18:00');
    expect(slotLabel('Sat-09')).toBe('Сб 09:00');
  });

  it('slotKey формирует ключ слота', () => {
    expect(slotKey('Wed', 9)).toBe('Wed-09');
    expect(slotKey('Fri', 19)).toBe('Fri-19');
  });

  it('initials берёт первые буквы двух слов', () => {
    expect(initials('Алина Смирнова')).toBe('АС');
    expect(initials('')).toBe('');
  });

  it('formatTimer форматирует секунды', () => {
    expect(formatTimer(65)).toBe('01:05');
    expect(formatTimer(3725)).toBe('01:02:05');
    expect(formatTimer(-3)).toBe('00:00');
  });

  it('validateAccount находит ошибки шага 1', () => {
    expect(Object.keys(validateAccount({ name: '', email: 'x', password: '123' }))).toEqual(['name', 'email', 'password']);
    expect(validateAccount({ name: 'Иван', email: 'a@b.ru', password: '12345678' })).toEqual({});
  });
});
