---
name: verify
description: Перевірити зміну справжнім запуском (Postgres + API + вітрина) зі свіжого клону в хмарній сесії, на тестових даних і без секретів.
---

# Перевірка запуском

Neon, Telegram, Monobank і Blob тут недоступні — лише локальна база з сідами.

1. Залежності й збірка: `bash scripts/check.sh` (ставить пакети, будує контракти, вітрину), потім `pnpm --filter @dt/api build`.
2. Postgres на 5433. Є docker-демон — `docker compose up -d postgres` (тоді порт 5432 і користувач з `.env.example`). Нема — локальні бінарники (initdb не працює від root, тому через звичайного користувача):
   ```bash
   PGBIN=$(ls -d /usr/lib/postgresql/*/bin | tail -1); D=$(mktemp -d /tmp/kpg.XXXX); chown nobody "$D"
   su nobody -s /bin/bash -c "$PGBIN/initdb -D $D/data -U dt --auth=trust >/dev/null && $PGBIN/pg_ctl -D $D/data -o '-p 5433 -k $D' -l $D/pg.log start && sleep 2 && $PGBIN/createdb -h $D -p 5433 -U dt doggietale"
   ```
3. Схема й тестові дані:
   ```bash
   export DATABASE_URL="postgresql://dt@localhost:5433/doggietale?schema=public" DIRECT_DATABASE_URL="postgresql://dt@localhost:5433/doggietale?schema=public"
   (cd apps/api && pnpm exec prisma migrate deploy && pnpm exec prisma db seed && pnpm run db:seed:catalog)
   ```
   Для каталогу з принтами й фото: `pnpm --filter @dt/api run db:seed:demo` (мітка `[DEMO]`).
4. API (:4000) і вітрина (:3000):
   ```bash
   (cd apps/api && PORT=4000 JWT_ACCESS_SECRET=local-test-access-0123456789abcdef JWT_REFRESH_SECRET=local-test-refresh-0123456789abcdef \
     CORS_ORIGINS=http://localhost:3000 WEB_PUBLIC_URL=http://localhost:3000 API_PUBLIC_URL=http://localhost:4000 \
     nohup node dist/main.js > /tmp/kudos-api.log 2>&1 &)
   (cd apps/web && API_ORIGIN=http://localhost:4000 API_INTERNAL_URL=http://localhost:4000/api/v1 NEXT_PUBLIC_SITE_URL=http://localhost:3000 \
     nohup pnpm exec next start -p 3000 > /tmp/kudos-web.log 2>&1 &)
   sleep 6
   ```
5. Що має працювати:
   ```bash
   curl -s localhost:4000/api/v1/health        # "database":true, migration = остання папка в prisma/migrations
   curl -s localhost:3000/api/v1/health        # той самий JSON через проксі вітрини
   curl -s localhost:3000/ | grep -o '<title>[^<]*</title>'
   curl -s -X POST localhost:4000/api/v1/leads -H 'content-type: application/json' -d '{"name":"Тест","phone":"+380671234567"}'   # {"ok":true,...}
   ```
   Плюс сторінка або ендпоінт, який ти змінив: `curl` і `grep` по тексту, який має зʼявитися.
6. Що має падати: `curl -s -o /dev/null -w '%{http_code}\n' localhost:4000/api/v1/auth/me` → 401 без cookie; `localhost:3000/prints/no-such-print` → 404.
7. Покажи вивід, потім `pkill -f "next start -p 3000"; pkill -f "node dist/main.js"` і `pg_ctl -D $D/data stop` (від того ж користувача).

Чекаут з Monobank і Telegram тут не перевірити (немає токенів): заявка збережеться з помилкою Telegram — це очікувано.
