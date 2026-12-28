import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { Toaster } from '@/components/ui/sonner'
import { AuthProvider, useAuth } from '@/hooks/useAuth'
import { WorkspaceProvider } from '@/hooks/useWorkspace'
import Dashboard from '@/pages/Dashboard'
import Discrepancies from '@/pages/Discrepancies'
import Jobs from '@/pages/Jobs'
import Landing from '@/pages/Landing'
import Login from '@/pages/Login'
import NotFound from '@/pages/NotFound'
import Reconciliation from '@/pages/Reconciliation'
import Reports from '@/pages/Reports'
import Settings from '@/pages/Settings'
import Signup from '@/pages/Signup'
import Transactions from '@/pages/Transactions'
import Upload from '@/pages/Upload'

function AuthGate() {
  const { user, isReady } = useAuth()
  const location = useLocation()

  if (!isReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background" role="status" aria-live="polite">
        <Loader2 className="size-5 animate-spin text-primary" aria-hidden="true" />
        <span className="sr-only">Checking your session…</span>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />
  }

  return (
    <WorkspaceProvider>
      <Outlet />
    </WorkspaceProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route index element={<Landing />} />
        <Route path="login" element={<Login />} />
        <Route path="signup" element={<Signup />} />
        <Route element={<AuthGate />}>
          <Route element={<AppLayout />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="transactions" element={<Transactions />} />
            <Route path="upload" element={<Upload />} />
            <Route path="reconciliation" element={<Reconciliation />} />
            <Route path="discrepancies" element={<Discrepancies />} />
            <Route path="reports" element={<Reports />} />
            <Route path="jobs" element={<Jobs />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
      </Routes>
      <Toaster />
    </AuthProvider>
  )
}
