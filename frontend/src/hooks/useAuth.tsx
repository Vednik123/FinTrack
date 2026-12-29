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
  initializationError: string | null
  signIn: (email: string, password: string) => Promise<AuthUser>
  signUp: (input: SignUpInput) => Promise<AuthUser>
  signOut: () => Promise<void>
  updateProfile: (input: ProfileInput) => Promise<AuthUser>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [initializationError, setInitializationError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    initializeAuth()
      .then((sessionUser) => {
        if (!cancelled) {
          setUser(sessionUser)
          setInitializationError(null)
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setUser(null)
          setInitializationError(
            error instanceof Error ? error.message : 'The authentication service is unavailable.',
          )
        }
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

  const signOut = useCallback(async () => {
    try {
      await signOutUser()
    } finally {
      setUser(null)
    }
  }, [])

  const updateProfile = useCallback(async (input: ProfileInput) => {
    const nextUser = await updateStoredProfile(input)
    setUser(nextUser)
    return nextUser
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ user, isReady, initializationError, signIn, signUp, signOut, updateProfile }),
    [user, isReady, initializationError, signIn, signUp, signOut, updateProfile],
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
