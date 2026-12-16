import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import AuthProvider from "@/context/AuthProvider"
import ProtectedRoute from "@/components/auth/ProtectedRoute"
import PublicLayout from "@/layouts/PublicLayout"
import LandingPage from "@/pages/LandingPage"
import LoginPage from "@/pages/LoginPage"
import LessonReportPage from "@/pages/LessonReportPage"
import SubjectsPage from "@/pages/SubjectsPage"

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Marketing / Landing Layout */}
          <Route path="/" element={<PublicLayout />}>
            <Route index element={<LandingPage />} />
          </Route>

          {/* Login & sign-up (one page, two modes) */}
          <Route path="/login" element={<LoginPage mode="login" />} />
          <Route path="/signup" element={<LoginPage mode="signup" />} />

          {/* Pages only for logged-in users */}
          <Route element={<ProtectedRoute />}>
            {/* First sign-in: choose subjects and add course material */}
            <Route path="/welcome" element={<SubjectsPage mode="welcome" />} />
            {/* Later: manage subjects and material */}
            <Route path="/subjects" element={<SubjectsPage mode="manage" />} />
            {/* Printable one-lesson report (full page, no header, so it prints cleanly) */}
            <Route path="/lessons/:id/report" element={<LessonReportPage />} />
          </Route>

          {/* Fallback redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
