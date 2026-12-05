import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { CollectionListDto, type MenuItemDto } from '@dt/contracts';
import { HeaderBar, type HeaderNavItem } from '@/features/chrome/header-bar';
import { serverFetchOrNull } from '@/lib/server-api';
import { getChrome } from '@/lib/site-settings';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from '@/config/social';

/**
 * Меню — з бази, а не з масиву в цьому файлі.
 *
 * Правило, яке лишилося з часів масиву, нікуди не поділося: у меню тільки
 * те, що працює. Мертвий пункт читається як зламаний сайт, а не як «скоро
 * буде» — тому вимкнені пункти сюди не приїжджають узагалі, їх відсіює API.
 *
 * Групування футера — за полем `group`: колонка називається так, як її
 * назвали в адмінці, а не так, як тут колись написали руками.
 */
/**
 * Адреси, які переїхали, а в меню з бази лишилися старі.
 *
 * Редирект і так спрацює, але посилання на редирект — зайвий крок для
 * людини й сигнал «сторінка переїхала» для пошуку. Змінять пункт в
 * адмінці — заміна просто перестане знаходити, що міняти.
 */
const MOVED: Readonly<Record<string, string>> = { '/spivpratsia': '/opt' };

function groupFooter(menu: readonly MenuItemDto[]): Array<[string, MenuItemDto[]]> {
  const groups = new Map<string, MenuItemDto[]>();
  for (const raw of menu) {
    if (raw.area !== 'FOOTER') continue;
    const item = MOVED[raw.href] ? { ...raw, href: MOVED[raw.href] as string } : raw;
    const list = groups.get(item.group) ?? [];
    list.push(item);
    groups.set(item.group, list);
  }
  return [...groups.entries()];
}

export async function PublicHeader() {
  const { settings: site, menu } = await getChrome();
  const nav = menu.filter((m) => m.area === 'HEADER');

  /*
   * Випадайка «Колекції» наповнюється каталогом, а не адмінкою меню.
   *
   * Пункти меню редагують руками, колекції публікують у своєму розділі —
   * зшивати їх удруге означало б два джерела правди й меню, що бреше після
   * кожної нової колекції. Тому діти вʼїжджають сюди в момент рендеру.
   * Якщо каталог мовчить — пункт лишається звичайним посиланням.
   */
  const collections = await serverFetchOrNull('/catalog/collections', CollectionListDto, 300);
  const children = (collections?.items ?? []).map((c) => ({
    id: c.id, href: `/collections/${c.slug}`, label: c.title,
  }));

  const items: HeaderNavItem[] = nav.map((m) => ({
    id: m.id, href: m.href, label: m.label,
    ...(m.href === '/collections' && children.length > 0 ? { children } : {}),
  }));

  return (
    <Suspense fallback={<div className="h-[4.4rem] border-b border-line" />}>
      <HeaderBar
        brand={site.brand}
        nav={items}
        phone={site.phone}
        phoneDisplay={site.phoneDisplay}
      />
    </Suspense>
  );
}

export async function PublicFooter() {
  const { settings: site, menu } = await getChrome();
  const columns = groupFooter(menu);

  return (
    <footer className="mt-16 border-t border-ink">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          {/* Біжучий песик зі слоганом — жива частина лого, а не декор. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-dog.svg" alt="" className="h-12 w-auto" draggable={false} />
          <p className="mt-2 font-medium text-ink">Одяг щасливих собачників</p>
          <p className="mt-2 leading-relaxed text-ink-muted">
            Друкуємо {site.cityIn}. Відправляємо по всій Україні.
          </p>
          {/*
            Посадкова під загальний запит «одяг з собаками». Пункти колонок
            приходять з адмінки меню, а це посилання потрібне на кожній
            сторінці незалежно від того, що там налаштували.
          */}
          <Link href="/odyag-z-sobakamy" className="link-sweep mt-2 inline-block w-fit text-ink-muted">
            Одяг з собаками
          </Link>
          {/* Посадкова під подарункові запити — з тієї ж причини, що й вище. */}
          <Link href="/podarunky" className="link-sweep mt-1 inline-block w-fit text-ink-muted">
            Подарунки собачникам
          </Link>
        </div>

        {columns.map(([title, items]) => (
          <nav key={title} aria-label={title} className="flex flex-col gap-2">
            <p className="label-eyebrow">{title}</p>
            {items.map((item) => (
              <Link key={item.id} href={item.href} className="link-sweep w-fit text-ink-muted">
                {item.label}
              </Link>
            ))}
          </nav>
        ))}

        <div className="flex flex-col gap-2">
          <p className="label-eyebrow">Звʼязок</p>
          {site.phoneDisplay && (
            <a href={`tel:${site.phone}`} className="link-sweep w-fit text-ink-muted">
              {site.phoneDisplay}
            </a>
          )}
          <a
            href={site.telegramUrl}
            target="_blank"
            rel="noreferrer"
            className="link-sweep w-fit text-ink-muted"
          >
            Telegram: @{site.telegram}
          </a>
          {INSTAGRAM_URL !== '' && (
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="me noreferrer"
              className="link-sweep w-fit text-ink-muted"
            >
              Instagram: @{INSTAGRAM_HANDLE}
            </a>
          )}
          {site.email && (
            <a href={`mailto:${site.email}`} className="link-sweep w-fit text-ink-muted">
              {site.email}
            </a>
          )}
        </div>
      </div>

      {/*
        Назва бренду розміром на всю ширину — замість логотипа, якого поки
        немає. Блідим тоном, бо це підпис під сторінкою, а не заголовок:
        його читають востаннє, а не першим.
      */}
      <p
        aria-hidden
        className="mx-auto max-w-7xl select-none overflow-hidden px-4 font-display text-[clamp(2rem,11vw,7.5rem)] font-extrabold uppercase leading-[0.9] tracking-tight text-ghost sm:px-6"
      >
        {site.brand}
      </p>

      {/*
        Реквізити продавця. Без них оферта посилається на сторону, якої на
        сайті ніде не видно — а покупець має розуміти, з ким має справу,
        не відкриваючи окремий документ.
      */}
      <div className="mt-6 border-t border-line">
        <div className="mx-auto max-w-7xl px-4 py-5 text-sm text-ink-subtle sm:px-6">
          {/* Коротка форма («ФОП Воронін О. П.»): повна назва живе в оферті. */}
          {site.legalEntityShort}
          {site.taxNumber ? <> · РНОКПП {site.taxNumber}</> : null}
        </div>
      </div>
    </footer>
  );
}

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <>
      {/*
        Посилання «до змісту» — і чому воно тут учетверте переписане.

        Перша версія ховала його зсувом (`-translate-y-20`) — зсув
        застосовувався до елемента в потоці, і на прокрученій сторінці
        пігулка лишалася на видноті. Друга ховала `sr-only` і показувала на
        `focus:` — надійніше, але `:focus` дає і клік мишею, і програмний
        `element.focus()`. Третя перейшла на `focus-visible` у переконанні,
        що програмний фокус його не вмикає.

        Не вмикає — залежно від браузера. Роутер App Router після переходу
        між сторінками ставить фокус на ПЕРШИЙ елемент розмітки, і цим
        першим елементом було саме посилання; чи спалахне воно при цьому,
        вирішувала внутрішня евристика браузера. У headless Chromium не
        спалахувало, у звичайному Chrome на маку — спалахувало. Тобто три
        версії поспіль ми лікували симптом: воно не мусить вирішувати, чи
        показуватись після програмного фокуса, — воно взагалі не мусить
        цей фокус отримувати.

        Обгортка й прибирає причину: першим елементом тепер є `div`, роутер
        ставить фокус на нього, а посилання лишається доступним рівно тим,
        для кого існує, — тим, хто дійшов до нього клавішею Tab.
      */}
      <div>
        <a
          href="#main"
          className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4 focus-visible:z-50 focus-visible:rounded-pill focus-visible:bg-ink focus-visible:px-5 focus-visible:py-3 focus-visible:text-sm focus-visible:font-semibold focus-visible:text-surface"
        >
          До змісту
        </a>
      </div>
      <div className="storefront flex min-h-screen flex-col">
        <PublicHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <PublicFooter />
      </div>
    </>
  );
}
