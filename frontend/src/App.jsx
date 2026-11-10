import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { useIsDesktop } from '@/hooks/useMediaQuery'
import AppShell from '@/components/layout/AppShell'
import PageTransition from '@/components/animations/PageTransition'
import RouteFallback from '@/components/animations/RouteFallback'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import NotFound from '@/pages/NotFound'
import useSocket from '@/hooks/useSocket'
import RouteSeo from '@/components/seo/RouteSeo'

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

// Phone layouts (separate views, not the desktop UI with things hidden)
const MHome = lazy(() => import('@/mobile/pages/MHome'))
const MLive = lazy(() => import('@/mobile/pages/MLive'))
const MMatches = lazy(() => import('@/mobile/pages/MMatches'))
const MMyTeams = lazy(() => import('@/mobile/pages/MMyTeams'))
const MLeagues = lazy(() => import('@/mobile/pages/MLeagues'))
const MLeagueDetails = lazy(() => import('@/mobile/pages/MLeagueDetails'))
const MTeamDetails = lazy(() => import('@/mobile/pages/MTeamDetails'))
const MMatchDetails = lazy(() => import('@/mobile/pages/MMatchDetails'))
const MPlayerDetails = lazy(() => import('@/mobile/pages/MPlayerDetails'))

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
  const isDesktop = useIsDesktop()
  const pick = (D, M) => page(isDesktop ? D : M)
  const location = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <AppShell>
      <RouteSeo />
      <PageTransition key={location.pathname}>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={pick(Home, MHome)} />
            <Route path="/live" element={pick(LiveMatches, MLive)} />
            <Route path="/matches" element={pick(Matches, MMatches)} />
            <Route path="/leagues" element={pick(Leagues, MLeagues)} />
            <Route path="/leagues/:id" element={pick(LeagueDetails, MLeagueDetails)} />
            <Route path="/my-teams" element={isDesktop ? <Navigate to="/profile?tab=following" replace /> : page(MMyTeams)} />
            <Route path="/search" element={page(Search)} />
            <Route path="/player/:id" element={pick(PlayerDetails, MPlayerDetails)} />
            <Route path="/team/:id" element={pick(TeamDetails, MTeamDetails)} />
            <Route path="/match/:id" element={pick(MatchDetails, MMatchDetails)} />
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
              element={page(Challenges)}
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
              element={<NotFound />}
            />
          </Routes>
        </Suspense>
      </PageTransition>
    </AppShell>
  )
}
