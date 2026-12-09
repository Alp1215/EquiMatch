# EquiMatch frontend (Gökdeniz Kurtoğlu, Dev 3)

React + Vite + Mantine 9 + React Router 8, as agreed on EDU-50.

| Jira | What | Files |
|---|---|---|
| EDU-53 | Frontend skeleton with page routing | `src/main.jsx`, `src/App.jsx`, `src/layout/AppLayout.jsx`, `src/routes/RequireRole.jsx`, `vite.config.js`, `postcss.config.cjs` |
| EDU-43 | Role-selection login page | `src/pages/LoginPage.jsx`, `src/auth/RoleContext.jsx` |
| EDU-49 | Archive search page with filters | `src/pages/ArchiveSearchPage.jsx`, `src/api/equivalences.js` |
| EDU-66 | "Add record" form for coordinators | `src/pages/AddRecordPage.jsx` |

## Run locally

```bash
cd frontend
cp .env.example .env      # VITE_USE_MOCK=true uses demo data until the backend is ready
npm install
npm run dev               # http://localhost:5173
```

Set `VITE_USE_MOCK=false` once the FastAPI backend runs on port 8000; Vite forwards `/api` to it.

## Pages

| Route | Role | Owner |
|---|---|---|
| `/login` | everyone | Gökdeniz (EDU-43) |
| `/archive` | both | Gökdeniz (EDU-49) |
| `/coordinator/records/new` | coordinator | Gökdeniz (EDU-66) |
| `/student/ai` | student | Şevval (EDU-64), placeholder |
| `/student/request` | student | Hüseyin Mete (EDU-26), placeholder |
| `/coordinator/requests` | coordinator | Hüseyin Mete (EDU-27), placeholder |

## API the frontend expects (agree with Alperen and Alptuğ)

- `GET /api/universities` → `[{ id, name }]`
- `GET /api/departments` → `["Software Engineering", ...]`
- `GET /api/courses/ostim` → `[{ id, code, name, ects }]`
- `GET /api/equivalences?q=&university_id=&department=&decision=` → list of records with `university`, `hostCourseCode`, `hostCourseName`, `hostEcts`, `ostimCourse {code,name,ects}`, `decision`, `academicYear`, `note`. `q` must do a case-insensitive partial match (SQL `ILIKE '%data min%'`).
- `POST /api/equivalences` (coordinator only) with `universityId, department, hostCourseCode, hostCourseName, hostEcts, ostimCourseId, decision, academicYear, note`.

If the backend uses different names, change only `src/api/equivalences.js`.
