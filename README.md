# Ascent

Локальный трекер развития. Сейчас в репозитории только каркас `apps/tracker`.

Доступ по умолчанию локальный: приложение слушает `127.0.0.1`.

## Требования

- Node.js 22 (см. `.nvmrc` и поле `engines`)
- pnpm 11
- Docker и Docker Compose

На машине уже могут работать другие PostgreSQL. Этот проект поднимает **свой** Compose-стек `ascent-dashboard` на хост-порту **55432**. Чужие контейнеры и системный PostgreSQL не используются.

## Запуск из чистого checkout

1. Установить зависимости и хуки:

```bash
pnpm install
```

`pnpm install` вызывает `prepare` и ставит Husky. Если хуки не появились:

```bash
pnpm exec husky
```

2. Скопировать окружение без секретов:

```bash
cp .env.example .env
cp .env.example apps/tracker/.env
```

Для ручной привязки pull requests токен не нужен. Чтобы синхронизировать один репозиторий по кнопке, задайте в локальном `.env` значения `GITHUB_TOKEN`, `GITHUB_OWNER` и `GITHUB_REPO`. Токен остаётся на сервере и в клиент не попадает. Живую проверку GitHub автотесты не выполняют.

3. Поднять PostgreSQL только этого проекта:

```bash
docker compose up -d
```

Проверка: контейнер `ascent-dashboard-postgres`, порт `127.0.0.1:55432`.

4. Подготовить Prisma 8 (контракт уже в каркасе; таблицы трекера появятся на следующем шаге):

```bash
pnpm --filter tracker contract:emit
```

Когда появятся миграции:

```bash
pnpm --filter tracker exec prisma db migrate
```

5. Обычный seed пустого плана без задач:

```bash
pnpm --filter tracker seed
```

Повторный seed не создаёт дубли и не удаляет уже записанные задачи, время и pull requests.

6. Запустить приложение:

```bash
pnpm --filter tracker dev
```

Откройте [http://127.0.0.1:3000](http://127.0.0.1:3000). Стартовая дата — сегодня в поясе плана или ближайшая граница периода.

Демо поднимается отдельно и пишет только в `ascent_test`:

```bash
pnpm --filter tracker seed:demo
```

Формат YAML описан в [`docs/yaml-format.md`](docs/yaml-format.md). Импорт:

```bash
pnpm --filter tracker import:yaml -- path/to/file.yaml
```

## Полезные команды

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm --filter tracker test:integration
pnpm build
pnpm --filter tracker seed
pnpm --filter tracker seed:demo
```

На `pre-commit` Husky запускает lint-staged по staged-файлам и unit-тесты последовательно, без e2e.

## Каталоги

- `apps/tracker` — приложение трекера
- `apps/marketplace`, `services`, `infrastructure`, `docs/adr`, `docs/experiments`, `learning` — заготовки
