# Учет внутренних заявок

Fullstack-приложение для создания, просмотра, редактирования и удаления внутренних заявок с поиском, фильтрацией, сортировкой и пагинацией на backend.

---

## Стек технологий

| Компонент | Технология |
|-----------|-----------|
| Backend | Python 3.12, FastAPI 0.138 |
| Frontend | React 19, TypeScript 5.7, Vite 6.0 |
| База данных | SQLite (через SQLAlchemy 2.0) |
| ORM | SQLAlchemy 2.0 |
| Валидация | Pydantic 2 |
| Аутентификация | Token-based (статический токен) |
| Контейнеризация | Docker, docker-compose |

---

## Структура проекта

```
./
├── src/                        # Backend (FastAPI)
│   ├── main.py                 # Точка входа, CORS, lifespan
│   ├── database.py             # SQLAlchemy engine и сессии
│   ├── models.py               # ORM-модель Application
│   ├── schemas.py              # Pydantic-схемы
│   ├── crud.py                 # CRUD-функции с фильтрацией/поиском/сортировкой
│   └── routers/
│       ├── application.py      # REST-эндпоинты заявок
│       └── auth.py             # POST /api/auth/login
├── frontend/                   # Frontend (React + TypeScript + Vite)
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── Dockerfile
│   └── src/
│       ├── main.tsx
│       ├── App.tsx             # Основной экран (состояние, фильтры, пагинация)
│       ├── styles.css
│       ├── api/
│       │   ├── applications.ts # HTTP-клиент для заявок
│       │   └── auth.ts         # HTTP-клиент для аутентификации
│       ├── components/
│       │   ├── AdminLogin.tsx
│       │   ├── ApplicationForm.tsx
│       │   ├── ApplicationList.tsx
│       │   └── applicationDetails.tsx
│       └── types/
│           └── application.ts
├── docker-compose.yaml         # Оркестрация backend + frontend
├── Dockerfile                  # Backend Dockerfile
├── requirements.txt            # Python-зависимости
└── applications.db             # SQLite-файл БД (создаётся автоматически)
```

---

## Быстрый запуск (локальная разработка)

### 1. Клонировать репозиторий

```bash
git clone <url-репозитория>
cd test_fullstack_dev
```

### 2. Запуск backend

**Требования:** Python 3.12+.

```powershell
# Создать и активировать виртуальное окружение
python -m venv .venv
.venv\Scripts\activate

# Установить зависимости
pip install -r requirements.txt

# Запустить сервер
uvicorn src.main:app --reload
```

Backend будет доступен по адресу: http://127.0.0.1:8000

Swagger-документация: http://127.0.0.1:8000/docs

### 3. Запуск frontend

**Требования:** Node.js 22+.

```powershell
cd frontend

# Установить зависимости
npm install

# Запустить dev-сервер
npm run dev
```

Frontend будет доступен по адресу: http://127.0.0.1:5173

> **Переменная окружения:** URL backend задаётся через `VITE_API_URL` (по умолчанию `http://127.0.0.1:8000`). Можно создать файл `frontend/.env`:
> ```
> VITE_API_URL=http://127.0.0.1:8000
> ```

---

## Запуск через Docker

```bash
# Собрать и запустить все сервисы
docker compose up --build

# Запустить в фоне
docker compose up --build -d
```

| Сервис | Адрес |
|--------|-------|
| Backend | http://127.0.0.1:8000 |
| Swagger UI | http://127.0.0.1:8000/docs |
| Frontend | http://127.0.0.1:5173 |

```bash
# Остановить контейнеры
docker compose down

# Остановить и удалить volume с БД
docker compose down -v
```

---

## API Endpoints

| Метод | URL | Доступ | Описание |
|-------|-----|--------|----------|
| GET | /health | Публичный | Проверка работы API |
| POST | /api/auth/login | Публичный | Вход администратора |
| GET | /api/applications | Публичный | Список заявок (с фильтрацией, поиском, сортировкой, пагинацией) |
| POST | /api/applications | Публичный | Создание заявки |
| GET | /api/applications/{id} | Публичный | Получение одной заявки |
| PATCH | /api/applications/{id} | Публичный | Редактирование заявки |
| DELETE | /api/applications/{id} | Только админ | Удаление заявки |

### Параметры списка (GET /api/applications)

| Параметр | Тип | Значения | По умолчанию |
|----------|-----|----------|-------------|
| status | string | new, in_progress, done | - |
| priority | string | low, normal, high | - |
| search | string | Поиск по title и description | - |
| sort | string | created_at_desc, created_at_asc, priority_desc, priority_asc | created_at_desc |
| limit | integer | 1-100 | 10 |
| offset | integer | >= 0 | 0 |

Пример запроса:
```
GET /api/applications?status=new&priority=high&search=printer&sort=created_at_desc&limit=5&offset=0
```

Формат ответа:
```json
{
  "items": [],
  "total": 0,
  "limit": 5,
  "offset": 0
}
```

### Аутентификация

Вход администратора:
```json
POST /api/auth/login
{
  "username": "admin",
  "password": "admin"
}
```

Ответ:
```json
{
  "token": "admin-token"
}
```

Удаление заявки требует заголовок:
```
DELETE /api/applications/1
Authorization: Bearer admin-token
```

---

## Бизнес-правила

1. **Заявку в статусе done нельзя редактировать** - PATCH возвращает 409 Conflict.
2. **Заявку в статусе done нельзя удалить** - DELETE возвращает 409 Conflict (даже для админа).
3. **Нельзя перевести заявку из done обратно** - попытка изменить статус с done на new или in_progress возвращает 409 Conflict.
4. **Удаление доступно только администратору** - DELETE без токена возвращает 401 Unauthorized.
5. **Статусы:** new -> in_progress -> done (без возможности отката).
6. **Приоритеты:** low, normal, high.

---

## Учётные данные

| Роль | Логин | Пароль |
|------|-------|--------|
| Администратор | admin | admin |

---

## Модель данных

```json
{
  "id": 1,
  "title": "string (3-120 символов)",
  "description": "string | null (макс. 1000 символов)",
  "status": "new | in_progress | done",
  "priority": "low | normal | high",
  "created_at": "datetime (UTC)",
  "updated_at": "datetime (UTC)"
}
```
