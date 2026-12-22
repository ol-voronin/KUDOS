import type { Prisma } from '@prisma/client';

/**
 * Як назвати принт людям, які збирають замовлення.
 *
 * Назва принта — це часто просто порода: «Джек-рассел» є і в «Бабаки в пабі»,
 * і в «Polo Бабаки», і в «F*ck winter». Без колекції в замовленні видно лише
 * породу, і команда щоразу перепитує клієнта, який саме принт він обрав.
 * Сам вибір у замовленні є завжди (`OrderItem.printId`), губилася лише назва,
 * тому тут тільки підпис, без змін у базі.
 */
export const PRINT_LABEL_SELECT = {
  title: true,
  slug: true,
  previewUrl: true,
  collections: { select: { collection: { select: { title: true } } } },
} as const satisfies Prisma.PrintSelect;

export interface LabelledPrint {
  readonly title: string;
  readonly collections: ReadonlyArray<{ readonly collection: { readonly title: string } }>;
}

export function printCollectionTitles(print: LabelledPrint): string[] {
  return print.collections.map((c) => c.collection.title).filter((t) => t.trim() !== '');
}

/** «Джек-рассел (Бабаки в пабі)»; без колекції — просто назва. */
export function printLabel(print: LabelledPrint): string {
  const collections = printCollectionTitles(print);
  return collections.length === 0 ? print.title : `${print.title} (${collections.join(', ')})`;
}

/**
 * Сторінка принта на вітрині, щоб у Telegram можна було глянути саме
 * зображення. Без `WEB_PUBLIC_URL` — undefined: назва піде без посилання,
 * а сповіщення однаково дійде.
 */
export function printPageUrl(slug: string, webBase = process.env['WEB_PUBLIC_URL']): string | undefined {
  if (webBase === undefined || webBase === '') return undefined;
  return `${webBase.replace(/\/+$/, '')}/prints/${encodeURIComponent(slug)}`;
}
