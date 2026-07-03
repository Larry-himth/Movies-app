import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Header } from './components/layout/Header'
import { PageBackdrop } from './components/layout/PageBackdrop'
import { useAuthBootstrap } from './features/auth/useAuthBootstrap'
import { HomePage } from './pages/Home/HomePage'
import { LoginPage } from './pages/Login/LoginPage'
import { MovieDetailPage } from './pages/MovieDetail/MovieDetailPage'
import { ProfilePage } from './pages/Profile/ProfilePage'
import { RegisterPage } from './pages/Register/RegisterPage'
import { SearchPage } from './pages/Search/SearchPage'
import { AdminFeedbackPage } from './pages/admin/AdminFeedbackPage'
import { AdminLayout } from './pages/admin/AdminLayout'
import { AdminMoviesPage } from './pages/admin/AdminMoviesPage'
import { AdminUsersPage } from './pages/admin/AdminUsersPage'
import { AdminRoute } from './routes/AdminRoute'
import { ProtectedRoute } from './routes/ProtectedRoute'

function App() {
  useAuthBootstrap()

  return (
    <BrowserRouter>
      <PageBackdrop />
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/movies/:id" element={<MovieDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route path="movies" element={<AdminMoviesPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="feedback" element={<AdminFeedbackPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
