import { ApiError, api, type ApiUser } from '@/services/api'
import { clearAccessToken, getAccessToken, setAccessToken } from '@/services/session'

export type AuthUser = ApiUser

export interface SignUpInput {
  name: string
  email: string
  password: string
}

export interface ProfileInput {
  name: string
  email: string
}

export async function initializeAuth(): Promise<AuthUser | null> {
  if (!getAccessToken()) return null
  try {
    return await api.getCurrentUser()
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      clearAccessToken()
      return null
    }
    throw error
  }
}

export async function signInWithEmail(email: string, password: string): Promise<AuthUser> {
  const response = await api.login({ email, password })
  setAccessToken(response.accessToken)
  return response.user
}

export async function signUpWithEmail(input: SignUpInput): Promise<AuthUser> {
  const response = await api.register(input)
  setAccessToken(response.accessToken)
  return response.user
}

export async function signOutUser() {
  try {
    if (getAccessToken()) await api.logout()
  } finally {
    clearAccessToken()
  }
}

export async function updateStoredProfile(input: ProfileInput): Promise<AuthUser> {
  return api.updateProfile(input)
}
