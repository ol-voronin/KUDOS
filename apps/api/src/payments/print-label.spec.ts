import { describe, expect, it } from 'vitest';
import { printCollectionTitles, printLabel, printPageUrl } from './print-label';

const jack = (collection: string) => ({ title: 'Джек-рассел', collections: [{ collection: { title: collection } }] });

describe('printLabel', () => {
  it('додає колекцію до назви-породи, щоб три «Джек-рассели» розрізнялись', () => {
    expect(printLabel(jack('Бабаки в пабі'))).toBe('Джек-рассел (Бабаки в пабі)');
    expect(printLabel(jack('Polo Бабаки'))).not.toBe(printLabel(jack('Бабаки в пабі')));
  });

  it('без колекції лишає просто назву', () => {
    expect(printLabel({ title: 'Бос дзвонить', collections: [] })).toBe('Бос дзвонить');
    expect(printCollectionTitles({ title: 'x', collections: [{ collection: { title: ' ' } }] })).toEqual([]);
  });
});

describe('printPageUrl', () => {
  it('будує адресу сторінки принта', () => {
    expect(printPageUrl('pab-dzhek-rassel', 'https://babaka.shop/')).toBe('https://babaka.shop/prints/pab-dzhek-rassel');
  });

  it('без адреси сайту — без посилання', () => {
    expect(printPageUrl('pab-dzhek-rassel', '')).toBeUndefined();
  });
});
