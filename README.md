# IntelliDoc — AI-Powered Document Intelligence

Full-stack document processing with **Django** (web + database), **FastAPI** (REST NLP/OCR API), and a separate **frontend** (templates + static assets).

## Project layout

```
IntelliDoc/
├── backend/                 # Django + FastAPI
│   ├── intellidoc/          # Django project settings & URLs
│   ├── users/               # Auth & profiles
│   ├── documents/           # Models, views, NLP/OCR engine
│   ├── api.py               # FastAPI app (port 8001)
│   ├── manage.py
│   ├── db.sqlite3           # SQLite database (created after migrate)
│   └── requirements.txt
├── frontend/
│   ├── templates/           # HTML (served by Django)
│   └── static/              # CSS, JS (api.js talks to FastAPI)
├── .venv/
├── run.ps1                  # Start both servers (Windows)
└── .env.example
```

## Quick start

### 1. Virtual environment & dependencies

```powershell
cd IntelliDoc
python -m venv .venv
.\.venv\Scripts\activate
pip install -r backend\requirements.txt
python -m spacy download en_core_web_sm
```

### 2. Database

```powershell
cd backend
python manage.py migrate
python manage.py createsuperuser
```

### 3. Run everything

```powershell
# From repo root
.\run.ps1
```

Or manually in two terminals:

```powershell
# Terminal 1 — Django (UI + auth + file storage)
cd backend
..\.\.venv\Scripts\python.exe manage.py runserver 8000

# Terminal 2 — FastAPI (NLP/OCR API)
cd backend
..\.\.venv\Scripts\python.exe -m uvicorn api:app --reload --port 8001
```

| Service  | URL |
|----------|-----|
| Web app  | http://127.0.0.1:8000 |
| API docs | http://127.0.0.1:8001/docs |

## Frontend ↔ Backend

- **Django (8000)** — pages, login/signup, uploads, SQLite persistence.
- **FastAPI (8001)** — `/api/summarize`, `/api/keywords`, `/api/extract-text`, etc.
- **`frontend/static/js/api.js`** — `IntelliDocAPI` client; base URL from `FASTAPI_BASE_URL` in settings / `.env`.

## What was fixed / added

| Issue | Fix |
|-------|-----|
| Broken root `manage.py` (`intellidoc` vs `intelliDoc`) | Canonical app under `backend/intellidoc/` |
| Duplicate nested `intelliDoc/` project | Use `backend/` only |
| Missing DB migrations for `documents` / `users` | `makemigrations` + `migrate` |
| Dashboard URL pointed to wrong template | Uses `documents.views.dashboard` |
| No frontend/API wiring | `api.js` + API status badge in navbar |

## Optional: PostgreSQL

Set in `backend/intellidoc/settings.py`:

```python
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': 'intellidoc_db',
        'USER': 'postgres',
        'PASSWORD': 'your_password',
        'HOST': 'localhost',
        'PORT': '5432',
    }
}
```

## Legacy root files

Older copies at the repo root (`documents/`, `templates/`, `manage.py`) can be removed after you confirm `backend/` + `frontend/` work. Active code lives in those two folders.
