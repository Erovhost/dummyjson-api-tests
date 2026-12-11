# DummyJSON API Tests

Автотесты REST API [dummyjson.com](https://dummyjson.com) для модулей **авторизации** и **товаров**.
Учебный проект: Playwright Test + TypeScript + Zod, запуск локально и в GitHub Actions.

![Playwright](https://img.shields.io/badge/Playwright-1.66-2EAD33?logo=playwright&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3.25-3E67B1)
![Tests](https://img.shields.io/badge/tests-32-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

---

## Содержание

- [Что проверяется](#что-проверяется)
- [Стек](#стек)
- [Быстрый старт](#быстрый-старт)
- [Команды](#команды)
- [Структура проекта](#структура-проекта)
- [Как устроены тесты](#как-устроены-тесты)
- [Особенности API](#особенности-api)
- [CI](#ci)
- [Публикация на GitHub](#публикация-на-github)

## Что проверяется

| Модуль          | Эндпоинты                                                              | Тестов |
| --------------- | ---------------------------------------------------------------------- | ------ |
| Авторизация     | `POST /auth/login`, `GET /auth/me`, `POST /auth/refresh`               | 11     |
| Товары — чтение | список, пагинация, `select`, сортировка, поиск, категории, товар по id | 14     |
| Товары — CRUD   | `POST /products/add`, `PUT`, `PATCH`, `DELETE`                         | 7      |
| **Итого**       |                                                                        | **32** |

Подробный тест-план с ожидаемыми результатами: [docs/test-plan.md](docs/test-plan.md).

## Стек

| Инструмент          | Зачем                                                                   |
| ------------------- | ----------------------------------------------------------------------- |
| **Playwright Test** | `APIRequestContext`, параллельный запуск, ретраи, HTML/JUnit отчёты     |
| **TypeScript**      | строгая типизация запросов и ответов                                    |
| **Zod**             | контрактная валидация тела ответа (поля и типы), а не только статус-код |
| **GitHub Actions**  | прогон тестов на каждый push/PR                                         |

Браузеры **не нужны** — `npx playwright install` запускать не требуется.

## Быстрый старт

```bash
git clone https://github.com/<your-username>/dummyjson-api-tests.git
cd dummyjson-api-tests
npm ci
npx playwright test
```

Открыть отчёт:

```bash
npx playwright show-report
```

Требования: Node.js 20+.

## Команды

| Команда                 | Что делает                  |
| ----------------------- | --------------------------- |
| `npm test`              | все тесты                   |
| `npm run test:auth`     | только авторизация          |
| `npm run test:products` | только товары               |
| `npm run test:smoke`    | смоук-набор (теги `@smoke`) |
| `npm run report`        | открыть HTML-отчёт          |
| `npm run typecheck`     | проверка типов              |
| `npm run format`        | форматирование Prettier     |

Полезные варианты запуска:

```bash
npx playwright test --grep AUTH          # по названию
npx playwright test --workers=1         # последовательно
npx playwright test --repeat-each=3     # проверка стабильности
```

Свой base URL:

```bash
# macOS / Linux
BASE_URL=https://dummyjson.com npx playwright test

# Windows PowerShell
$env:BASE_URL="https://dummyjson.com"; npx playwright test
```

## Структура проекта

```text
dummyjson-api-tests/
├─ src/
│  ├─ api/
│  │  ├─ http-client.ts        # обёртка над APIRequestContext
│  │  ├─ auth.api.ts           # /auth/login, /auth/me, /auth/refresh
│  │  └─ products.api.ts       # /products/*
│  ├─ config/env.ts            # baseURL, CI-флаги
│  ├─ data/
│  │  ├─ users.ts              # тестовые пользователи
│  │  └─ products.ts           # payload'ы и id
│  ├─ fixtures/api.fixture.ts  # фикстуры: клиенты, сессия, токен
│  ├─ schemas/
│  │  ├─ auth.schema.ts
│  │  ├─ common.schema.ts
│  │  └─ product.schema.ts
│  └─ utils/schema.ts          # expectSchema() с читаемыми ошибками
├─ tests/
│  ├─ auth.spec.ts
│  ├─ products.read.spec.ts
│  └─ products.crud.spec.ts
├─ docs/test-plan.md
├─ .github/workflows/api-tests.yml
├─ playwright.config.ts
├─ .editorconfig / .prettierrc.json / .prettierignore
├─ .nvmrc / .gitignore
├─ LICENSE
└─ README.md
```

## Как устроены тесты

**1. Тонкий HTTP-клиент** (`src/api/http-client.ts`)
Все запросы идут с `failOnStatusCode: false`, поэтому негативные сценарии (`400`, `401`, `404`)
проверяются ассертами, а не падают внутри клиента. `undefined`-параметры не попадают в query string.

**2. API-модули** (`src/api/*.api.ts`)
Один метод = один эндпоинт. Тесты не собирают URL руками:

```ts
const response = await productsApi.list({ limit: 5, skip: 10 });
```

**3. Фикстуры** (`src/fixtures/api.fixture.ts`)
Логин выполняется **один раз на воркер**, токен переиспользуется всеми тестами — это экономит
запросы и снижает риск упереться в rate limit:

```ts
test('...', async ({ authApi, session }) => {
  const response = await authApi.me(session.accessToken);
});
```

**4. Контрактные проверки** (`expectSchema`)
Тест падает не только на неверном статусе, но и если из ответа пропало поле или изменился его тип.
Сообщение содержит список несовпавших полей:

```ts
const product = expectSchema(productSchema, await response.json());
```

**5. Изоляция**
Тесты не зависят от порядка запуска и работают параллельно (`fullyParallel: true`).

## Особенности API

При проектировании тестов поведение API проверялось вручную, и часть результатов оказалась
нестандартной — эти случаи задокументированы отдельными тестами:

| Наблюдение                                                          | Как учтено                                    |
| ------------------------------------------------------------------- | --------------------------------------------- |
| `limit=0` возвращает **все** 194 товара, а не пустой список         | PRD-04 проверяет `products.length === total`  |
| `POST /products/add` без `title` отвечает `201`                     | PRD-16 фиксирует отсутствие валидации         |
| `PUT`/`PATCH`/`DELETE` не сохраняют изменения (мок)                 | проверяется тело ответа, а не повторный `GET` |
| Неизвестная категория → `200` и пустой массив                       | PRD-14                                        |
| JWT с битой структурой (`a.b.c`) → `500 invalid token` вместо `401` | AUTH-09 фиксирует дефект                      |
| Rate limit ~100 запросов/мин                                        | один логин на воркер, 2 воркера в CI          |

## CI

Workflow [`.github/workflows/api-tests.yml`](.github/workflows/api-tests.yml) запускается на
`push` в `main`, на `pull_request` и вручную. Он делает `npm ci`, `typecheck`, прогон тестов
и загружает артефакты `playwright-report` и `junit-results`.

## Публикация на GitHub

```bash
git init
git add .
git commit -m "test: add API tests for auth and products"
git branch -M main
git remote add origin https://github.com/<your-username>/dummyjson-api-tests.git
git push -u origin main
```

После первого прогона в Actions замените `<your-username>` в бейдже и добавьте его в начало README:

```markdown
[![API tests](https://github.com/<your-username>/dummyjson-api-tests/actions/workflows/api-tests.yml/badge.svg)](https://github.com/<your-username>/dummyjson-api-tests/actions/workflows/api-tests.yml)
```

## Лицензия

[MIT](LICENSE)
