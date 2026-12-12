# EquiMatch

A web platform for OSTİM Technical University where students can search past Erasmus course equivalences, get AI-assisted OSTİM course suggestions, and submit equivalence requests for coordinator approval.

## Project Structure

- `/backend` – REST API, role-based access control, and database operations (FastAPI + PostgreSQL)
- `/frontend` – Student and coordinator interfaces (React + Vite)
- `/ai` – Course similarity and suggestion model (TF-IDF + cosine similarity)

## Local Setup

### 1. Clone the repository

```bash
git clone [https://github.com/Alp1215/EquiMatch.git](https://github.com/Alp1215/EquiMatch.git)
cd EquiMatch
git checkout dev
```

### 2. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
# Windows (PowerShell):
.venv\Scripts\Activate.ps1
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
```

Copy `backend/.env.example` to `backend/.env` and set your local `DATABASE_URL`, then start the server:

```bash
uvicorn main:app --reload
```

- API runs at `http://localhost:8000` (Swagger docs: `http://localhost:8000/docs`).
- Verify the backend and database connection via `GET http://localhost:8000/health` (`connected`).

### 3. Frontend (React + Vite)

```bash
cd frontend
npm install && npm run dev
```

- Frontend runs at `http://localhost:5173`.
- Run unit tests with `npm test`.

## Branch & Commit Rules

- `main`: Stable, approved releases only (direct push disabled; PR required).
- `dev`: Daily development and integration branch.
- Prefix commit messages with the Jira ticket key (e.g., `EDU-18: add backend and frontend run instructions to README`).