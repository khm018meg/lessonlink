# LessonLink frontend

The web app for LessonLink: record lessons, keep them in a library, and get AI notes,
flashcards, quizzes and a printable report for each one.

Built with **React 19**, **Vite**, **Tailwind CSS v4**, **shadcn/ui** components and **React Router**.
It talks to the FastAPI backend in `../test_backend`.

## Running it

```bash
npm install      # first time, or after packages change
npm run dev      # http://localhost:5173 (and http://<your-ip>:5173 on the local network)
```

The backend must be running too (`uv run uvicorn main:app --reload` in `test_backend`).
While developing, Vite forwards every `/api/...` request to the backend on port 8000
(see `vite.config.js`).

## Pages

| Address | Page | File |
|---------|------|------|
| `/` | Landing page + your lesson library (when logged in) | `src/pages/LandingPage.jsx` |
| `/login`, `/signup` | Log in / create an account | `src/pages/LoginPage.jsx` |
| `/welcome` | First sign-in: choose subjects, add course material | `src/pages/SubjectsPage.jsx` |
| `/subjects` | My subjects: add/remove subjects and material | `src/pages/SubjectsPage.jsx` |
| `/lessons/:id/report` | Printable report for one lesson (login needed) | `src/pages/LessonReportPage.jsx` |

## Where things are

- `src/components/lessons/`: recorder, audio player, lesson viewer (notes, flashcards, quiz, transcript), notes status
- `src/components/auth/`: `ProtectedRoute` (pages that need a login) and `HeaderAccount` (Log in / your name + Log out)
- `src/context/AuthProvider.jsx` + `src/hooks/useAuth.js`: who is logged in, `login()`, `register()`, `logout()`
- `src/lib/api.js`: talking to the backend (adds the login token automatically)
- `src/lib/lessonsApi.js`: everything to do with lessons (list, create, upload audio, AI notes)
- `src/lib/subjectsApi.js`: subjects and course material
- `src/components/ui/`: reusable building blocks (button, input, badge, card, dialog)
- `src/layouts/PublicLayout.jsx`: header and footer around the landing page
