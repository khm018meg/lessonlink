# LessonLink — Happy Path


LessonLink records every one-to-one lesson, gives the student notes afterwards, and sends parents a monthly report on their child's progress, with no extra work for teachers
LessonLink records lessons and turns them into study material: a transcript, a summary, Cornell notes,
flashcards, a quiz and a printable lesson report. Students choose their subjects and can add their
textbook, so the notes point to the pages the teacher mentions ("open page 42").

This repository is the frontend. The backend (FastAPI) is in a separate repository: https://github.com/khm018meg/lesson_link_backend.git

## 1. Access / Launch

- Live URL (no local launch required if deployed): not deployed yet; for the demo it runs on the local network (below).
- Or Local / LAN Launch (accessible on local network):
  1. Backend, in `test_backend`: `uv run uvicorn main:app --reload --port 8000`
  2. Frontend, in `test_frontend`: `npm install` (first time), then `npm run dev`
  3. Open `http://<local-ip>:5173` on any device on the same Wi-Fi (Vite prints it as "Network"; on a Mac, `ipconfig getifaddr en0` shows the IP).

  On other devices, recording with the microphone needs a secure (https) page, so use **Upload Audio** there;
  live microphone recording works on the presenting laptop (`http://localhost:5173`).

## 2. Working Click Sequence

1. Open `http://<local-ip>:5173`: the LessonLink landing page.
2. Click **Log in**, then **Sign up**. Enter a username, email and password (8+ characters), choose **Student**, click **Create account**.
3. Result: the **Welcome** page. Pick your subjects (for example **Biology** and **Mathematics**), click **Continue**.
4. On **Biology**, click **Upload PDF or text** and choose a textbook chapter (PDF). Result: the file appears with its page count. Click **Start recording lessons**.
5. Click **Record Lesson**. Enter a title, check the subject is **Biology**, choose **Microphone**, click **Start Recording**, speak for 30 seconds (mention a page, e.g. "open page 41"), click **Stop & Save**.
   (On another device: choose **Upload Audio** and pick an audio file instead.)
6. Result: the lesson card shows **Transcribing the recording…**, then **Writing notes, flashcards and quiz…**, then the notes appear (about 1–2 minutes).
7. Click the lesson card. Result: play the recording and open the **AI Summary**, **Cornell Notes**, **Flashcards**, **Quiz** and **Transcript** tabs; notes cite the textbook page when the teacher mentioned one.
8. Click **Report**. Result: a printable lesson report (overview, outline with times, key terms, homework, quiz with answer key); click **Print / Save as PDF**.
9. Click your name → **My subjects** to add or remove subjects and material; **Log out** ends the session.

## 3. Tech Stack

- **React 19 + Vite**: the single-page web app and its fast development server (also serves it on the local network).
- **Tailwind CSS v4 + shadcn/ui**: styling and ready-made accessible components (buttons, inputs, dialogs).
- **React Router**: pages and protected routes (login, welcome, subjects, report).
- **MediaRecorder + Web Audio API (browser)**: records the microphone or a browser tab and draws the live sound meter.
- **FastAPI (Python)**: the backend API for accounts, subjects, lessons, recordings and AI notes.
- **SQLite + SQLAlchemy**: the database for users, subjects, lessons and notes.
- **JWT + bcrypt**: secure login tokens and hashed passwords.
- **Groq (Whisper + gpt-oss-120b)**: free AI transcription and note writing; OpenAI + Claude can be switched on for higher quality.
- **ffmpeg (via imageio-ffmpeg)**: compresses long recordings and cuts them into 10-minute pieces for transcription.
- **pypdf**: reads uploaded textbooks page by page (with the book's own page numbers) so notes can cite pages.
- **uv and npm**: install and run the Python and JavaScript dependencies.
