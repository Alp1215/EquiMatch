# EquiMatch frontend (Gökdeniz Kurtoğlu, Dev 3)

React + Vite + Mantine 9 + React Router 8, as agreed on EDU-50.

| Jira | What | Files |
|---|---|---|
| EDU-53 | Frontend skeleton with page routing | `src/main.jsx`, `src/App.jsx`, `src/layout/AppLayout.jsx`, `src/routes/RequireRole.jsx`, `vite.config.js`, `postcss.config.cjs` |
| EDU-43 | Role-selection login page | `src/pages/LoginPage.jsx`, `src/auth/RoleContext.jsx`, `src/auth/roles.js` |
| EDU-49 | Archive search page with filters | `src/pages/ArchiveSearchPage.jsx`, `src/api/equivalences.js`, `src/utils/search.js` |
| EDU-66 | "Add record" form for coordinators | `src/pages/AddRecordPage.jsx`, `src/utils/recordValidation.js` |

## Run locally

```bash
cd frontend
cp .env.example .env      # VITE_USE_MOCK=true uses demo data until the backend is ready
npm install
npm run dev               # http://localhost:5173
```

Run the unit tests with `npm test` (Vitest).

In demo mode, records added with the "Add record" form are kept in the browser's localStorage, so they stay in the archive after a reload. Clear the site data to reset the demo.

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
- `GET /api/equivalences?q=&university_id=&department=&decision=` → list of records with `university`, `hostCourseCode`, `hostCourseName`, `hostEcts`, `ostimCourse {code,name,ects}`, `decision`, `academicYear`, `note`. `q` must do a case-insensitive partial match on host and OSTİM course name and code, where every word of `q` must appear (so "data min" finds "Data Mining"). See `src/utils/search.js` for the exact rules the demo uses.
- `POST /api/equivalences` (coordinator only) with `universityId, department, hostCourseCode, hostCourseName, hostEcts, ostimCourseId, decision, academicYear, note`.

If the backend uses different names, change only `src/api/equivalences.js`.
