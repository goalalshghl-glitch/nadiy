import { lazy, Suspense, useEffect, useState } from 'react'
import ErrorBoundary from './ui/components/ErrorBoundary'
import { HashRouter, NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { Apple, ChartNoAxesColumn, Dumbbell, Home as HomeIcon, User } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import * as repo from './db/repo'
import Onboarding from './ui/pages/Onboarding'
import Home from './ui/pages/Home'
import { currentSpace, GUEST } from './auth/space'
import AccountStart from './ui/pages/AccountStart'
import { useAutoSync } from './sync/useSync'
import { applyTheme, initialTheme, type Theme } from './ui/theme'

const ProfilePage = lazy(() => import('./ui/pages/Profile'))
const Settings = lazy(() => import('./ui/pages/Settings'))
const Train = lazy(() => import('./ui/pages/train/Train'))
const Library = lazy(() => import('./ui/pages/train/Library'))
const ExerciseDetail = lazy(() => import('./ui/pages/train/ExerciseDetail'))
const SessionPage = lazy(() => import('./ui/pages/train/Session'))
const Summary = lazy(() => import('./ui/pages/train/Summary'))
const HistoryPage = lazy(() => import('./ui/pages/train/HistoryPage'))
const Nutrition = lazy(() => import('./ui/pages/nutrition/Nutrition'))
const Progress = lazy(() => import('./ui/pages/progress/Progress'))
const Coach = lazy(() => import('./ui/pages/coach/Coach'))

export default function App() {
  // null = ما زال يُحمَّل، undefined = لا يوجد ملف
  const profile = useLiveQuery(async () => (await repo.getProfile()) ?? undefined, [], null)
  const [theme, setTheme] = useState<Theme>(initialTheme)
  const signedIn = currentSpace() !== GUEST
  useAutoSync(signedIn)

  useEffect(() => {
    applyTheme(theme)
    repo.getSetting<Theme>('theme', theme).then((t) => { setTheme(t); applyTheme(t) })
  }, [])

  if (profile === null) return null
  if (!profile) return signedIn ? <AccountStart /> : <Onboarding />

  return (
    <HashRouter>
      <main className="app">
        <ErrorBoundary>
        <Suspense fallback={<div className="page-loading" aria-busy="true" />}>
        <Routes>
          <Route path="/" element={<Home profile={profile} />} />
          <Route path="/profile" element={<ProfilePage profile={profile} />} />
          <Route path="/train" element={<Train profile={profile} />} />
          <Route path="/train/library" element={<Library profile={profile} />} />
          <Route path="/train/ex/:id" element={<ExerciseDetail profile={profile} />} />
          <Route path="/train/session" element={<SessionPage profile={profile} />} />
          <Route path="/train/s/:id" element={<Summary profile={profile} />} />
          <Route path="/train/history" element={<HistoryPage />} />
          <Route path="/nutrition" element={<Nutrition profile={profile} />} />
          <Route path="/progress" element={<Progress profile={profile} />} />
          <Route path="/coach" element={<Coach profile={profile} />} />
          <Route path="/settings" element={<Settings theme={theme} setTheme={setTheme} />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
        </Suspense>
        </ErrorBoundary>
      </main>
      <nav className="nav" aria-label="التنقل الرئيسي">
        <div className="nav-inner">
          <NavLink to="/" end><HomeIcon size={22} />الرئيسية</NavLink>
          <NavLink to="/train"><Dumbbell size={22} />التمارين</NavLink>
          <NavLink to="/nutrition"><Apple size={22} />التغذية</NavLink>
          <NavLink to="/progress"><ChartNoAxesColumn size={22} />التقدم</NavLink>
          <NavLink to="/profile"><User size={22} />ملفي</NavLink>
        </div>
      </nav>
    </HashRouter>
  )
}
