# TaskNest — Task & Reminder Manager

A full-stack starter application built with React, JavaScript, Tailwind CSS, FastAPI, SQLAlchemy, PostgreSQL, and APScheduler.

## Features
- Create, list, edit, complete, and delete tasks
- Search tasks and filter by status/priority
- Store tasks persistently in PostgreSQL
- Dashboard counts and upcoming deadlines
- Backend scheduler checks due reminders every 60 seconds
- In-app reminder feed and browser notifications (permission-based)
- Optional SMTP email reminders (configure `.env`)
- Responsive, sky-blue/emerald gradient UI with subtle star-like decoration

## Project structure
```text
task-reminder-app/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   ├── reminders.py
│   │   └── config.py
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
└── docker-compose.yml
```

## 1. Requirements
- Python 3.10+
- Node.js 18+
- Docker Desktop (recommended for PostgreSQL), or a local PostgreSQL server

## 2. Start PostgreSQL
From the project root:
```bash
docker compose up -d db
```
This starts PostgreSQL on `localhost:5432` with:
- Database: `tasknest`
- Username: `tasknest`
- Password: `tasknest_dev_password`

For an existing PostgreSQL installation, create a database and update `backend/.env`.

## 3. Start the backend
```bash
cd backend
python -m venv .venv
```
Activate it:
- Windows PowerShell: `.venv\\Scripts\\Activate.ps1`
- macOS/Linux/WSL: `source .venv/bin/activate`

Install dependencies:
```bash
pip install -r requirements.txt
```
Copy `.env.example` to `.env`, then run:
```bash
uvicorn app.main:app --reload
```
API docs: http://127.0.0.1:8000/docs

The backend creates the tables automatically on first start.

## 4. Start the frontend
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the URL printed by Vite (usually http://localhost:5173).

## 5. Reminder behavior
- Each task can have a due date/time and a reminder lead time (at due time, 10 minutes, 1 hour, or 1 day before).
- The backend scheduler checks every minute and creates an in-app notification once per task.
- If browser notifications are allowed, the frontend displays a browser notification while the app is open.
- To send email, configure SMTP settings in `backend/.env`. Email delivery requires a valid SMTP account and network access. For Gmail, use an App Password rather than your normal account password.
- Reminder checks use the server's local timezone. For production, standardize server/database time to UTC and add user timezone support.

## 6. API endpoints
- `GET /api/tasks` — list tasks; supports `q`, `status`, `priority`
- `POST /api/tasks` — create task
- `GET /api/tasks/{id}` — retrieve one task
- `PUT /api/tasks/{id}` — update task
- `DELETE /api/tasks/{id}` — delete task
- `GET /api/notifications` — list reminder notifications
- `PATCH /api/notifications/{id}/read` — mark notification read
- `GET /api/dashboard` — dashboard statistics
- `GET /health` — health check

## Notes
This is a learning/development starter. Before deployment, add authentication, authorization, migrations (Alembic), HTTPS, stronger secrets, rate limiting, and robust timezone handling. Do not expose database credentials or SMTP secrets in frontend code.
