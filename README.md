# CampusConnect

CampusConnect is a full-stack campus placement management platform connecting students, placement officers, and recruiting companies. It supports the placement workflow from student profiles and job opportunities through applications, interviews, and placement analytics.

## Features

- **Role-based portals** for students, placement officers, and companies
- **Authentication** with JWT access tokens and bcrypt password hashing
- **Student profiles and resumes**, including resume upload and download
- **Placement drives and opportunities** with eligibility checks and application tracking
- **Recruitment workflows** for company verification, application reviews, and interview scheduling
- **Announcements** targeted to platform roles
- **Placement analytics** for officers
- **Assessments** with MCQ and programming questions, submissions, officer review, and rankings
- **Repeatable demo data** and API workflow smoke tests for local development

> Programming answers are stored for placement-officer review; submitted source code is not executed by the application.

## Tech stack

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router, Axios |
| Backend | Python, FastAPI, Pydantic |
| Database | MySQL, SQLAlchemy |
| Authentication | JWT, bcrypt |

## Project structure

```text
backend/
  app/
    controllers/   Business logic
    core/          Configuration, database, authentication, dependencies
    models/        SQLAlchemy models
    routers/       FastAPI endpoints
    utils/         Shared helpers
    views/         Request and response schemas
  migrations/      SQL migration scripts for existing databases
  tests/           API smoke tests
frontend/
  src/
    controllers/   UI state and actions
    models/        Frontend data models
    router/        Application routes
    services/      API clients
    views/         Pages and reusable components
```

## Requirements

- Python and pip
- Node.js and npm
- MySQL 8.0 or later

## Run locally (Windows PowerShell)

### 1. Clone the repository

```powershell
git clone https://github.com/Deepika-cse-17/CampusConnect.git
cd CampusConnect
```

### 2. Create the database

Start MySQL and create the application database:

```sql
CREATE DATABASE campusconnect_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

### 3. Configure and start the backend

```powershell
cd backend
Copy-Item .env.example .env
```

Edit `backend/.env` and set `DATABASE_URL` to your local MySQL credentials. The example file also includes settings for the JWT secret, CORS origins, and resume storage. Keep `.env` private; do not commit it.

Create a virtual environment, install dependencies, and start the API:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

The API is available at `http://127.0.0.1:8000`. Interactive API documentation is at `http://127.0.0.1:8000/docs`, and the health endpoint is `http://127.0.0.1:8000/api/v1/health`.

### 4. Start the frontend

Open another PowerShell window at the repository root:

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Open the Vite URL printed in the terminal (by default, `http://localhost:5173`). The frontend API URL can be changed with `VITE_API_BASE_URL` in `frontend/.env`.

## Demo data

To populate a local development database with sample students, companies, opportunities, applications, and announcements, stop the backend and run:

```powershell
cd backend
.\.venv\Scripts\python.exe seed.py
```

The seeder is restricted to `APP_ENV=development` and is safe to run more than once. It prints the demo account details it creates. You can set `DEMO_PASSWORD`, `OFFICER_EMAIL`, and `OFFICER_PASSWORD` before running it to customize newly created demo accounts. Existing accounts are not assigned new passwords.

Do not use demo accounts or development secrets in a production deployment.

## Database migrations

On a new database, the application creates its schema during startup. If you are upgrading an existing database, apply the SQL files in [`backend/migrations/`](backend/migrations/) in date order, and only if the corresponding columns are not already present.

## Tests and production build

Run the backend API smoke tests:

```powershell
cd backend
.\.venv\Scripts\python.exe -m pip install -r requirements-test.txt
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Build the frontend for production:

```powershell
cd frontend
npm run build
```

## Security notes

- Keep `.env` files, database credentials, and production JWT secrets out of version control.
- Replace development defaults with strong, unique secrets and configure production CORS origins before deployment.
- The demo seeder is for local development only.
- Programming assessment submissions are reviewed by officers and must not be executed directly.
