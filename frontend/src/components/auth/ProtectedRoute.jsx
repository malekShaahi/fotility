import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
export default function ProtectedRoute({children, admin=false}) { const {loading,loggedIn,user}=useAuth(), location=useLocation(), {t}=useLanguage(); if(loading)return <div className="py-20 text-center text-sm text-[var(--color-muted)]">{t('session.checking')}</div>; if(!loggedIn)return <Navigate to="/login" replace state={{from:location}}/>; if(admin && !['admin','administrator'].includes(String(user?.role||'').toLowerCase())) return <Navigate to="/profile" replace/>; return children }
