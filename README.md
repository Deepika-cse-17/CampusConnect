# CampusConnect — Student & Campus Placement Management Platform

Full-stack web application built with **React + Vite (CSS, Axios)**, **Python FastAPI**, **SQLAlchemy**, and **MySQL** using a modular MVC-inspired architecture.

## Current Progress: Phase 5 (Seed Data, Verification & Polish)

- JWT authentication (`PyJWT`) + `bcrypt` password hashing
- Role-based access control (`STUDENT`, `OFFICER`, `COMPANY`)
- MVC-inspired backend (`models/`, `views/`, `controllers/`, `routers/`, `core/`)
- MVC-inspired frontend (`models/`, `services/`, `controllers/`, `views/`, `router/`)
- Landing page, Login, Registration, Navbar, Sidebar, and Role Dashboards
- Placement drives and role-based opportunity publishing
- Server-side student eligibility evaluation and application tracking
- Interview scheduling and status tracking for officers, companies, and students
- Role-targeted placement announcements
- Placement analytics by department and company
- Python 3 programming assessments with isolated code execution and hidden-test grading
- Repeatable development demo data and end-to-end API smoke coverage

## Setup Instructions

### 1. MySQL Database
Create the database in MySQL 8.0+:
```sql
CREATE DATABASE campusconnect_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Update `backend/.env` with your MySQL credentials:
```env
DATABASE_URL=mysql+pymysql://root:YOUR_PASSWORD@localhost:3306/campusconnect_db
```
If your MySQL password contains URL-reserved characters, percent-encode them in
`DATABASE_URL` (for example, `@` as `%40` and `:` as `%3A`). For example, the
password `p@ss:word` becomes `p%40ss%3Aword` in the URL. Keep the actual
password private.

For existing MySQL databases, add the assessment test cases if the earlier
migration has not been applied, then apply both answer migrations:
```sql
ALTER TABLE assessment_questions ADD COLUMN test_cases JSON NULL;
ALTER TABLE assessment_answers ADD COLUMN programming_language VARCHAR(20) NULL;
ALTER TABLE assessment_answers ADD COLUMN is_graded BOOLEAN NOT NULL DEFAULT TRUE;
```
Run only the statements for columns that are not already present. The corresponding
SQL files are in `backend/migrations/`. Fresh databases get these columns when
the application creates its schema.

Programming assessments do not execute submitted code. Students choose Python 3,
C++, Java, or JavaScript and submit their source for placement-officer review.
Each programming question requires exactly four test cases, including at least
one visible sample and one hidden case. Officers can inspect all four cases and
the expected outputs, assign points manually, and finalize the assessment score.
Rankings include an attempt only after all submitted programming answers have
been reviewed. Never run student code directly in the CampusConnect backend.

### 2. Backend (FastAPI)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe seed.py
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```
API docs will be available at `http://127.0.0.1:8000/docs`.

The demo seeder is development-only and safe to run more than once. Newly created
demo student/company accounts use `Campus@123` by default; set `DEMO_PASSWORD`
before running it to override that default. The seeded officer account is
`officer@campusconnect.edu`; an existing account's password is not changed.

Run the API workflow smoke test with:
```powershell
cd backend
.\.venv\Scripts\python.exe -m pip install -r requirements-test.txt
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

### 3. Frontend (React + Vite)
```powershell
cd frontend
npm install
npm run dev
```
Frontend will run at `http://localhost:5173`.
