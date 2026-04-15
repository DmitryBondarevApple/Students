# VetControl MVP — PRD & Implementation Status

## Original Problem Statement
VetControl — облачная информационная система для ветеринарного учёта, контроля эпизоотической ситуации и раннего выявления рисков в хозяйствах с КРС. MVP реализует Этапы 1+2 из PRD.

## Architecture
- **Backend**: FastAPI (Python) + MongoDB (motor async)
- **Frontend**: React 19 + Tailwind CSS + Shadcn UI + Phosphor Icons
- **Auth**: JWT (httpOnly cookies + Bearer header), bcrypt hashing
- **DB**: MongoDB (vetcontrol)

## User Personas & Roles
| Role | Access |
|------|--------|
| admin | Полный доступ, управление пользователями и справочниками |
| chief_vet | Все животные, случаи, отчёты, аналитика |
| vet_specialist | Полевой ввод событий, поиск животных |
| manager | Дашборды, отчёты, карточки (только чтение) |

## Core Requirements (Static)
1. JWT авторизация с 4 ролями
2. Справочники (болезни, симптомы, вакцины, препараты, породы)
3. Учёт животных (CRUD, поиск, фильтрация)
4. Учёт мероприятий (вакцинация, лечение, осмотр, профилактика, падёж)
5. Случаи заболеваний (создание, статусы, тяжесть)
6. Дашборд с KPI и предупреждениями
7. Отчёты (6 типов)
8. Аналитика (графики за 8 недель)
9. Управление пользователями
10. Демо-данные (хозяйство, 30 животных, 60 событий, 12 случаев, 5 предупреждений)

## What's Been Implemented (Jan 2026)

### Backend
- [x] JWT auth (login, logout, me, refresh, brute force protection)
- [x] CRUD: animals, events, disease cases, references, farms, sites, groups, users
- [x] Dashboard API (KPIs + alerts + sites summary + recent events)
- [x] Analytics API (weekly trends for 8 weeks)
- [x] Role-based access control
- [x] Audit logging for events
- [x] Auto-seeding demo data on startup
- [x] MongoDB indexes
- [x] References: full edit + delete (not just archive)

### Frontend
- [x] Login page with hero image
- [x] Dashboard with KPI grid, alerts, sites, recent events
- [x] Animals: list with search/filter/pagination + card with event/case tabs
- [x] Events: list with type filter + creation wizard (type-specific fields)
- [x] Disease Cases: list with filters + detail with status management
- [x] References: tabbed management (diseases, symptoms, vaccines, drugs, breeds)
- [x] Users: list + create dialog
- [x] Reports: 6 report types with preview
- [x] Analytics: bar/line charts (Recharts)
- [x] Layout: sidebar navigation + glassmorphism top bar + global search
- [x] Design: Manrope/IBM Plex Sans, earthy green theme (#2D4739), Russian UI

### Testing
- Backend: 100% pass
- Frontend: 95% pass

## Prioritized Backlog

### P0 (Next)
- [ ] Веб-эмулятор полевого интерфейса (Этап 4)
- [ ] Предупреждения и риск-скоринг автоматический (Этап 3)

### P1
- [ ] Импорт животных из Excel
- [ ] Экспорт отчётов в Excel/PDF
- [ ] Смена пароля
- [ ] Групповые операции с животными
- [ ] Форма создания нового животного с привязкой к площадке

### P2
- [ ] Редактирование карточки животного
- [ ] Конструктор отчётов
- [ ] Offline-кеширование для веб-эмулятора
- [ ] Интеграция с ВетИС
- [ ] Нативное мобильное приложение

## Next Tasks
1. Реализовать веб-эмулятор полевого интерфейса
2. Добавить автоматический риск-скоринг
3. Импорт/экспорт данных
