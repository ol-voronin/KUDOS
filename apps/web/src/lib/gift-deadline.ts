/**
 * До якого дня замовити, щоб подарунок приїхав до Нового року.
 *
 * Рахується з того самого строку друку, що й усюди на сайті (налаштування),
 * плюс запас на дорогу Новою Поштою. Дата не вписана руками: зміниться строк
 * друку — зсунеться й вона, а після дедлайну рядок зникає сам.
 *
 * Чисті функції без `Date.now()` усередині: «сьогодні» приходить аргументом,
 * інакше це не перевірити тестом.
 */

/** Запас на доставку Новою Поштою, календарних днів. */
export const NP_TRANSIT_DAYS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

function utcDate(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month, day));
}

function isWeekend(date: Date): boolean {
  const dow = date.getUTCDay();
  return dow === 0 || dow === 6;
}

/** Дата після `days` робочих днів від `from` (сам день замовлення не рахується). */
export function addWorkingDays(from: Date, days: number): Date {
  let current = from;
  let left = days;
  while (left > 0) {
    current = new Date(current.getTime() + DAY_MS);
    if (!isWeekend(current)) left -= 1;
  }
  return current;
}

/**
 * Останній день замовлення, за якого посилка встигає до 30 грудня.
 *
 * 30-го, а не 31-го: забрати посилку на пошті в останній день року — це вже
 * не «встигли».
 */
export function newYearOrderDeadline(year: number, productionDays: number): Date {
  const arriveBy = utcDate(year, 11, 30);
  let candidate = arriveBy;
  for (let i = 0; i < 60; i += 1) {
    candidate = new Date(candidate.getTime() - DAY_MS);
    // Замовлення у вихідні беремо в роботу в понеділок — обіцяти під нього
    // дедлайн означало б рахувати дні, яких у друкарні немає.
    if (isWeekend(candidate)) continue;
    const shipped = addWorkingDays(candidate, productionDays);
    const arrives = new Date(shipped.getTime() + NP_TRANSIT_DAYS * DAY_MS);
    if (arrives.getTime() <= arriveBy.getTime()) return candidate;
  }
  return candidate;
}

/** Сьогоднішня дата за київським часом, як опівніч UTC — щоб порівнювати дні. */
export function kyivToday(now: Date): Date {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const get = (type: string): number => Number(parts.find((p) => p.type === type)?.value ?? '0');
  return utcDate(get('year'), get('month') - 1, get('day'));
}

const MONTHS_GENITIVE = [
  'січня', 'лютого', 'березня', 'квітня', 'травня', 'червня',
  'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня',
] as const;

/**
 * «21 грудня» — або `null`, якщо зараз не передноворічний сезон чи дедлайн
 * уже минув. Показуємо з листопада: раніше про ялинку ніхто не думає.
 */
export function newYearDeadlineLabel(now: Date, productionDays: number): string | null {
  const today = kyivToday(now);
  if (today.getUTCMonth() < 10) return null;
  const deadline = newYearOrderDeadline(today.getUTCFullYear(), productionDays);
  if (today.getTime() > deadline.getTime()) return null;
  return `${deadline.getUTCDate()} ${MONTHS_GENITIVE[deadline.getUTCMonth()]}`;
}
