import { afterEach, describe, expect, it } from 'vitest';
import { clarityProjectIdFromEnv } from './tracking.service';

describe('Clarity з env', () => {
  afterEach(() => { delete process.env['CLARITY_PROJECT_ID']; });

  it('порожньо, якщо змінної немає', () => {
    expect(clarityProjectIdFromEnv()).toBe('');
  });

  it('ідентифікатор проєкту — як є', () => {
    process.env['CLARITY_PROJECT_ID'] = ' abc123xyz9 ';
    expect(clarityProjectIdFromEnv()).toBe('abc123xyz9');
  });

  it('щось інше, ніж літери й цифри, не пропускає', () => {
    process.env['CLARITY_PROJECT_ID'] = 'abc"); alert(1);//';
    expect(clarityProjectIdFromEnv()).toBe('');
  });
});
