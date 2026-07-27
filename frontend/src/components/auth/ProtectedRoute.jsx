import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
export default function ProtectedRoute({children, admin=false}) { const {loading,loggedIn,user}=useAuth(), location=useLocation(); if(loading)return <div className="py-20 text-center text-sm text-[var(--color-muted)]">Checking your session…</div>; if(!loggedIn)return <Navigate to="/login" replace state={{from:location}}/>; if(admin && !['admin','administrator'].includes(String(user?.role||'').toLowerCase())) return <Navigate to="/profile" replace/>; return children }
