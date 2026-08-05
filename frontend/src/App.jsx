import { useState, useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import AppShell from '@/components/layout/AppShell'
import LoadingScreen from '@/components/animations/LoadingScreen'
import PageTransition from '@/components/animations/PageTransition'
import PlayerDetails from '@/pages/PlayerDetails'
import TeamDetails from '@/pages/TeamDetails'
import Home from '@/pages/Home'; import LiveMatches from '@/pages/LiveMatches'; import Matches from '@/pages/Matches'; import Leagues from '@/pages/Leagues'; import LeagueDetails from '@/pages/LeagueDetails'; import Search from '@/pages/Search'; import Profile from '@/pages/Profile'; import MatchDetails from '@/pages/MatchDetails'; import Admin from '@/pages/Admin'
import { Login, Register, ForgotPassword, ResetPassword, VerifyEmail, ResendEmail } from '@/pages/AuthPages'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import useSocket from './hooks/useSocket'
const page = C => <PageTransition><C /></PageTransition>
export default function App(){const [loading,setLoading]=useState(true);useSocket();const location=useLocation();useEffect(()=>{window.scrollTo(0,0)},[location.pathname]);if(loading)return <LoadingScreen onDone={()=>setLoading(false)}/>;return <AppShell><AnimatePresence mode="wait"><Routes location={location} key={location.pathname}><Route path="/" element={page(Home)}/><Route path="/live" element={page(LiveMatches)}/><Route path="/matches" element={page(Matches)}/><Route path="/leagues" element={page(Leagues)}/><Route path="/leagues/:id" element={page(LeagueDetails)}/><Route path="/search" element={page(Search)}/><Route path="/player/:id" element={page(PlayerDetails)}/><Route path="/team/:id" element={page(TeamDetails)}/><Route path="/match/:id" element={page(MatchDetails)}/><Route path="/login" element={page(Login)}/><Route path="/register" element={page(Register)}/><Route path="/forgot-password" element={page(ForgotPassword)}/><Route path="/resend-email" element={page(ResendEmail)}/><Route path="/verify-email/:token" element={page(VerifyEmail)}/><Route path="/reset-password/:token" element={page(ResetPassword)}/><Route path="/profile" element={<ProtectedRoute>{page(Profile)}</ProtectedRoute>}/><Route path="/admin" element={<ProtectedRoute admin>{page(Admin)}</ProtectedRoute>}/><Route path="*" element={<div className="py-16 text-center"><h1 className="font-display text-2xl font-semibold">Page not found</h1><a href="/" className="mt-3 inline-block text-[var(--color-emerald)]">Go home</a></div>}/></Routes></AnimatePresence></AppShell>}
