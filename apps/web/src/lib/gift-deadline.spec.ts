import { describe, expect, it } from 'vitest';
import { addWorkingDays, newYearDeadlineLabel, newYearOrderDeadline } from './gift-deadline';

const d = (iso: string) => new Date(iso);

describe('addWorkingDays', () => {
  it('перестрибує вихідні', () => {
    // Пʼятниця 18.12.2026 + 5 робочих = пʼятниця 25.12.
    expect(addWorkingDays(d('2026-12-18T00:00:00Z'), 5)).toEqual(d('2026-12-25T00:00:00Z'));
  });

  it('нуль днів — той самий день', () => {
    expect(addWorkingDays(d('2026-12-18T00:00:00Z'), 0)).toEqual(d('2026-12-18T00:00:00Z'));
  });
});

describe('newYearOrderDeadline', () => {
  it('5 робочих днів друку + 3 дні дороги: замовити до 18 грудня 2026', () => {
    // 18.12 (пт) → друк до 25.12 (пт) → дорога до 28.12. 21.12 (пн) дав би 31.12 — пізно.
    expect(newYearOrderDeadline(2026, 5)).toEqual(d('2026-12-18T00:00:00Z'));
  });

  it('довший друк — раніший дедлайн', () => {
    expect(newYearOrderDeadline(2026, 7).getTime()).toBeLessThan(newYearOrderDeadline(2026, 5).getTime());
  });
});

describe('newYearDeadlineLabel', () => {
  it('у грудні до дедлайну — дата словами', () => {
    expect(newYearDeadlineLabel(d('2026-12-05T12:00:00Z'), 5)).toBe('18 грудня');
  });

  it('у день дедлайну ще показуємо', () => {
    expect(newYearDeadlineLabel(d('2026-12-18T10:00:00Z'), 5)).toBe('18 грудня');
  });

  it('після дедлайну — нічого', () => {
    expect(newYearDeadlineLabel(d('2026-12-19T10:00:00Z'), 5)).toBeNull();
  });

  it('влітку — нічого', () => {
    expect(newYearDeadlineLabel(d('2026-07-01T10:00:00Z'), 5)).toBeNull();
  });
});
