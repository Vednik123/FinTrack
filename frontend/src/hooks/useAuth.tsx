import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  initializeAuth,
  signInWithEmail,
  signOutUser,
  signUpWithEmail,
  updateStoredProfile,
  type AuthUser,
  type ProfileInput,
  type SignUpInput,
} from '@/services/auth'

interface AuthContextValue {
  user: AuthUser | null
  isReady: boolean
  signIn: (email: string, password: string) => Promise<AuthUser>
  signUp: (input: SignUpInput) => Promise<AuthUser>
  signOut: () => void
  updateProfile: (input: ProfileInput) => Promise<AuthUser>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    initializeAuth()
      .then((sessionUser) => {
        if (!cancelled) setUser(sessionUser)
      })
      .catch(() => {
        if (!cancelled) setUser(null)
      })
      .finally(() => {
        if (!cancelled) setIsReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const nextUser = await signInWithEmail(email, password)
    setUser(nextUser)
    return nextUser
  }, [])

  const signUp = useCallback(async (input: SignUpInput) => {
    const nextUser = await signUpWithEmail(input)
    setUser(nextUser)
    return nextUser
  }, [])

  const signOut = useCallback(() => {
    signOutUser()
    setUser(null)
  }, [])

  const updateProfile = useCallback(async (input: ProfileInput) => {
    const nextUser = await updateStoredProfile(input)
    setUser(nextUser)
    return nextUser
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ user, isReady, signIn, signUp, signOut, updateProfile }),
    [user, isReady, signIn, signUp, signOut, updateProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.')
  }
  return context
}
