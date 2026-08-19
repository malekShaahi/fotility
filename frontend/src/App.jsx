import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import AppShell from '@/components/layout/AppShell'
import PageTransition from '@/components/animations/PageTransition'
import RouteFallback from '@/components/animations/RouteFallback'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import useSocket from '@/hooks/useSocket'

const Home = lazy(() => import('@/pages/Home'))
const LiveMatches = lazy(() => import('@/pages/LiveMatches'))
const Matches = lazy(() => import('@/pages/Matches'))
const Leagues = lazy(() => import('@/pages/Leagues'))
const LeagueDetails = lazy(() => import('@/pages/LeagueDetails'))
const Search = lazy(() => import('@/pages/Search'))
const Profile = lazy(() => import('@/pages/Profile'))
const MatchDetails = lazy(() => import('@/pages/MatchDetails'))
const PlayerDetails = lazy(() => import('@/pages/PlayerDetails'))
const TeamDetails = lazy(() => import('@/pages/TeamDetails'))
const Admin = lazy(() => import('@/pages/Admin'))
const Challenges = lazy(() => import('@/pages/Challenges'))

const Login = lazy(() => import('@/pages/AuthPages').then((m) => ({ default: m.Login })))
const Register = lazy(() => import('@/pages/AuthPages').then((m) => ({ default: m.Register })))
const ForgotPassword = lazy(() => import('@/pages/AuthPages').then((m) => ({ default: m.ForgotPassword })))
const ResetPassword = lazy(() => import('@/pages/AuthPages').then((m) => ({ default: m.ResetPassword })))
const VerifyEmail = lazy(() => import('@/pages/AuthPages').then((m) => ({ default: m.VerifyEmail })))
const ResendEmail = lazy(() => import('@/pages/AuthPages').then((m) => ({ default: m.ResendEmail })))

const page = (C) => (
  <PageTransition>
    <C />
  </PageTransition>
)

export default function App() {
  useSocket()
  const location = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <AppShell>
      <PageTransition key={location.pathname}>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={page(Home)} />
            <Route path="/live" element={page(LiveMatches)} />
            <Route path="/matches" element={page(Matches)} />
            <Route path="/leagues" element={page(Leagues)} />
            <Route path="/leagues/:id" element={page(LeagueDetails)} />
            <Route path="/search" element={page(Search)} />
            <Route path="/player/:id" element={page(PlayerDetails)} />
            <Route path="/team/:id" element={page(TeamDetails)} />
            <Route path="/match/:id" element={page(MatchDetails)} />
            <Route path="/login" element={page(Login)} />
            <Route path="/register" element={page(Register)} />
            <Route path="/forgot-password" element={page(ForgotPassword)} />
            <Route path="/resend-email" element={page(ResendEmail)} />
            <Route path="/verify-email/:token" element={page(VerifyEmail)} />
            <Route path="/reset-password/:token" element={page(ResetPassword)} />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  {page(Profile)}
                </ProtectedRoute>
              }
            />
            <Route
              path="/challenges"
              element={
                <ProtectedRoute>
                  {page(Challenges)}
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute admin>
                  {page(Admin)}
                </ProtectedRoute>
              }
            />
            <Route
              path="*"
              element={
                <div className="py-16 text-center">
                  <h1 className="font-display text-2xl font-semibold">Page not found</h1>
                  <a href="/" className="mt-3 inline-block text-[var(--color-emerald)]">
                    Go home
                  </a>
                </div>
              }
            />
          </Routes>
        </Suspense>
      </PageTransition>
    </AppShell>
  )
}
