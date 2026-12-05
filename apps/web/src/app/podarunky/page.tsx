import type { Metadata } from 'next';
import Link from 'next/link';
import { BreedListDto, formatUAH, minor, PrintListDto } from '@dt/contracts';
import { PublicShell } from '@/components/public-shell';
import { Section } from '@/components/section';
import { ButtonLink } from '@/components/ui';
import { PrintGrid, SectionHead } from '@/features/home/print-card';
import { plural } from '@/features/home/blocks';
import { LIST } from '@/features/analytics/lists';
import { NP_TARIFF_ESTIMATE } from '@/config/order-terms';
import { serverFetchOrNull } from '@/lib/server-api';
import { breadcrumbJsonLd, collectionPageJsonLd, faqJsonLd, JsonLd } from '@/lib/json-ld';
import { freeShippingLabel, getSettings } from '@/lib/site-settings';
import { newYearDeadlineLabel, NP_TRANSIT_DAYS } from '@/lib/gift-deadline';

/**
 * Посадкова «Подарунки собачникам».
 *
 * Навіщо. Реклама на подарункові запити («подарунок дружині», «що подарувати
 * на Миколая», «подарунок собачнику») вела на `/prints` — каталог із 94
 * принтів і фільтром за породою, де про подарунок ані слова. За тиждень
 * 30.11–05.12.2026 з 91 відвідувача з реклами картку товару відкрили одиниці,
 * у кошик поклав один, замовлень нуль (GA4). Людина, яка шукає подарунок,
 * породу чужого пса часто не знає й гортати 94 картки не буде.
 *
 * Тому тут — короткий вибір замість каталогу:
 *   · спершу принти, які підходять будь-кому (без породи);
 *   · потім вхід за породою — для тих, хто її знає;
 *   · сезонна колекція;
 *   · і відповіді на те, що питають саме про подарунок: розмір, строк, обмін.
 *
 * Звертання на «ви» — за шпаргалкою голосу бренду від 01.12.2026.
 *
 * Числа (ціна «від», строк, поріг доставки, дедлайн до Нового року) — з
 * каталогу й налаштувань, не вписані руками.
 */

const BASE = process.env['NEXT_PUBLIC_SITE_URL'] ?? 'http://localhost:3000';
const PATH = '/podarunky';

/** Принти без породи: підходять, коли про пса відомо лише те, що він є. */
const UNIVERSAL_COLLECTION = 'blahodiina-babaka';
/** Сезонна колекція: принти за породами на холодну пору. */
const SEASONAL_COLLECTION = 'fck-winter';
const GRID_SIZE = 8;

/** Породи з найбільшим попитом у пошуку (Keyword Planner, 17.10.2026), у порядку попиту. */
const TOP_BREEDS = ['taksa', 'doberman', 'mops', 'shpits', 'frantsuzkyi-buldog', 'korgi'] as const;

export const revalidate = 300;

async function load() {
  const [universal, seasonal, cheapest, breeds, site] = await Promise.all([
    serverFetchOrNull(`/catalog/prints?page=1&perPage=${GRID_SIZE}&collection=${UNIVERSAL_COLLECTION}`, PrintListDto, 300),
    serverFetchOrNull(`/catalog/prints?page=1&perPage=${GRID_SIZE}&collection=${SEASONAL_COLLECTION}`, PrintListDto, 300),
    // Найдешевший принт — джерело для «від … ₴», щоб ціна не розходилась із карткою.
    serverFetchOrNull('/catalog/prints?page=1&perPage=1&sort=cheap', PrintListDto, 300),
    serverFetchOrNull('/catalog/breeds', BreedListDto, 300),
    getSettings(),
  ]);
  const fromMinor = cheapest?.items[0]?.fromPriceMinor ?? null;
  return {
    universal: universal?.items ?? [],
    seasonal: seasonal?.items ?? [],
    printTotal: cheapest?.total ?? 0,
    breeds: (breeds?.items ?? []).filter((b) => b.printCount > 0),
    fromPrice: fromMinor !== null ? formatUAH(minor(fromMinor)) : null,
    site,
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const { universal, fromPrice, site } = await load();
  const title = `Подарунки собачникам: худі й футболки з собаками | ${site.brand}`;
  const description = [
    'Подарунок для тих, у кого вдома головний пес: худі, світшоти й футболки з собаками.',
    fromPrice ? `Від ${fromPrice}.` : '',
    `Друкуємо ${site.cityIn} до ${site.productionDaysMax} робочих днів, Нова Пошта по Україні.`,
  ].filter(Boolean).join(' ');

  return {
    title,
    description,
    alternates: { canonical: PATH },
    openGraph: {
      title, description, type: 'website', url: PATH,
      ...(universal[0] ? { images: [universal[0].previewUrl] } : {}),
    },
  };
}

export default async function GiftsPage() {
  const { universal, seasonal, printTotal, breeds, fromPrice, site } = await load();

  const freeFrom = freeShippingLabel(site);
  const days = site.productionDaysMax;
  const daysWord = plural(days, 'робочого дня', 'робочих днів', 'робочих днів');
  const breedCount = breeds.length;
  const bySlug = new Map(breeds.map((b) => [b.slug, b]));
  const topBreeds = TOP_BREEDS.flatMap((slug) => {
    const b = bySlug.get(slug);
    return b ? [b] : [];
  });
  const deadline = newYearDeadlineLabel(new Date(), days);

  const faq: ReadonlyArray<{ q: string; a: string }> = [
    {
      q: 'Чи встигне подарунок до свята?',
      a: `Друкуємо ${site.cityIn} під кожне замовлення — до ${days} ${daysWord}, і одразу відправляємо Новою Поштою; дорога зазвичай займає до ${NP_TRANSIT_DAYS} днів.${deadline !== null ? ` Щоб посилка приїхала до Нового року, замовляйте до ${deadline}.` : ''}`,
    },
    {
      q: 'Я не знаю, яка в них порода. Що брати?',
      a: 'Принт без породи — такі зібрані на початку цієї сторінки. Вони про любов до собак загалом, тож підійдуть і власниці такси, і господарю дворняги з характером.',
    },
    {
      q: 'Як вгадати з розміром?',
      a: 'Найпростіше — підглянути бірку на речі, яку людина вже носить. Розмірні сітки є на сторінці виробів. Сумніваєтесь між двома — беріть більший: вільне худі носять, тісне лежить у шафі.',
    },
    {
      q: 'А якщо не підійде?',
      a: 'Річ із принтом друкуємо під конкретне замовлення, тому обмін і повернення — лише за браку або нашої помилки. Саме тому розмір краще перевірити заздалегідь.',
    },
    {
      q: 'Скільки це коштує?',
      a: `${fromPrice ? `Від ${fromPrice}. ` : ''}Світшоти й худі дорожчі: точну суму видно на сторінці принта, щойно оберете річ.`,
    },
    {
      q: 'Скільки коштує доставка?',
      a: `Нова Пошта по всій Україні: відділення, поштомат або курʼєр. Від ${freeFrom} доставка за наш рахунок, менші замовлення — за тарифом перевізника (орієнтовно ${NP_TARIFF_ESTIMATE.replace('~', '')}), оплата при отриманні.`,
    },
    {
      q: 'Можна зробити принт саме з їхнім псом?',
      a: 'Так. Надішліть фото собаки через бриф «Свій принт» — намалюємо саме його. Це довше за готовий принт, тож якщо подарунок до дати, напишіть про неї в брифі.',
    },
  ];

  return (
    <PublicShell>
      <JsonLd data={breadcrumbJsonLd([
        { name: 'Головна', url: `${BASE}/` },
        { name: 'Подарунки', url: `${BASE}${PATH}` },
      ])} />
      {universal.length > 0 && (
        <JsonLd data={collectionPageJsonLd({
          name: 'Подарунки собачникам',
          description: 'Худі, світшоти й футболки з собаками — у подарунок.',
          url: `${BASE}${PATH}`,
        }, universal, BASE)} />
      )}
      <JsonLd data={faqJsonLd(faq)} />

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-12">
        <nav aria-label="Хлібні крихти" className="text-sm text-ink-muted">
          <Link href="/" className="hover:underline">Головна</Link>
          <span className="px-1.5">·</span>
          <span className="text-ink">Подарунки</span>
        </nav>

        {deadline !== null && (
          <p className="sticker mt-5">До Нового року — замовляйте до {deadline}</p>
        )}
        <h1 className="mt-4 font-display text-hero font-bold text-ink">
          Подарунки <span className="wave-underline">собачникам</span>
        </h1>
        <p className="mt-4 max-w-prose text-lg leading-relaxed text-ink-muted">
          Для тих, у кого вдома головний пес. Шкарпетки й чашку вони вже мають.
          Худі з собакою — ще ні.
        </p>
        <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-ink">
          {fromPrice && <li>Від {fromPrice}</li>}
          <li>Друк до {days} {daysWord}</li>
          <li>Нова Пошта по Україні, від {freeFrom} — за наш рахунок</li>
        </ul>

        <div className="mt-10">
          <SectionHead
            title="Не знаєте породу? Беріть ці"
            subtitle="Про любов до собак загалом. Підійдуть кожному, хто розмовляє з псом як з людиною."
            href={`/collections/${UNIVERSAL_COLLECTION}`}
            hrefLabel="Уся колекція"
          />
          {universal.length > 0 ? (
            <PrintGrid prints={universal} list={LIST.gifts} listId="podarunky-universal" aboveFold />
          ) : (
            <p className="text-ink-muted">
              Добірка зараз оновлюється. Зазирніть в{' '}
              <Link href="/prints" className="underline underline-offset-4">усі принти</Link>.
            </p>
          )}
        </div>
      </div>

      {topBreeds.length > 0 && (
        <Section tone="cream">
          <SectionHead
            title="Знаєте породу — ще простіше"
            subtitle="Власник такси хоче таксу. Власник мопса — мопса. Тут усе чесно."
            href="/breeds"
            hrefLabel={`Усі ${breedCount} ${plural(breedCount, 'порода', 'породи', 'порід')}`}
          />
          <ul className="flex flex-wrap gap-2">
            {topBreeds.map((b) => (
              <li key={b.slug}>
                <ButtonLink href={`/breeds/${b.slug}`} variant="quiet" size="sm">
                  {b.name}
                  <span className="text-ink-subtle">{b.printCount}</span>
                </ButtonLink>
              </li>
            ))}
            <li>
              <ButtonLink href="/breeds" variant="quiet" size="sm">Інша порода →</ButtonLink>
            </li>
          </ul>
        </Section>
      )}

      {seasonal.length > 0 && (
        <Section>
          <SectionHead
            title="F*ck winter"
            subtitle="Зима — не привід сидіти вдома. Принаймні так вважає пес."
            href={`/collections/${SEASONAL_COLLECTION}`}
            hrefLabel="Уся колекція"
          />
          <PrintGrid prints={seasonal} list={LIST.gifts} listId="podarunky-winter" />
          {printTotal > 0 && (
            <div className="mt-8">
              <ButtonLink href="/prints" size="lg">
                Усі {printTotal} {plural(printTotal, 'принт', 'принти', 'принтів')} →
              </ButtonLink>
            </div>
          )}
        </Section>
      )}

      <Section tone="cream">
        <h2 className="font-display text-2xl font-bold text-ink">Як подарувати й не промахнутись</h2>
        <div className="mt-4 flex max-w-prose flex-col gap-4 leading-relaxed text-ink-muted">
          <p>
            <strong className="text-ink">Принт.</strong> Знаєте породу — беріть її. Не знаєте — принт без
            породи з добірки вгорі. Помилитись тут важко: собачник радіє будь-якій речі з собакою,
            окрім тієї, де намальований кіт.
          </p>
          <p>
            <strong className="text-ink">Річ і розмір.</strong> Більшість принтів друкуємо на футболці, світшоті
            чи худі — обираєте на сторінці принта. Розмір підгляньте на бірці речі, яку людина вже
            носить; розмірні сітки — на сторінці{' '}
            <Link href="/vyroby" className="underline underline-offset-4">виробів</Link>.
          </p>
          <p>
            <strong className="text-ink">Строк.</strong> Друкуємо {site.cityIn} під замовлення, до {days} {daysWord},
            далі Нова Пошта.
            {deadline !== null && <> Щоб встигнути до Нового року, замовляйте до {deadline}.</>}
          </p>
          <p>
            <strong className="text-ink">Зовсім особисте.</strong> Надішліть фото їхнього пса — намалюємо
            саме його. Це{' '}
            <Link href="/svoya-ideya" className="underline underline-offset-4">свій принт</Link>, і він
            потребує більше часу, ніж готовий.
          </p>
        </div>
      </Section>

      <Section>
        <h2 className="font-display text-2xl font-bold text-ink">Питають перед подарунком</h2>
        <div className="mt-4 max-w-3xl divide-y divide-line border-y border-line">
          {faq.map((item) => (
            <details key={item.q} className="group py-4">
              <summary className="flex cursor-pointer items-center justify-between gap-3 font-medium text-ink">
                {item.q}
                <span aria-hidden className="text-ink-subtle transition-transform group-open:rotate-180">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </span>
              </summary>
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-ink-muted">{item.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-6 text-sm text-ink-muted">
          Більше відповідей — на сторінці{' '}
          <Link href="/faq" className="underline underline-offset-4">частих запитань</Link>.
        </p>
      </Section>
    </PublicShell>
  );
}
