export interface AuthUser {
  id: string
  name: string
  email: string
  role: string
  createdAt: string
}

export interface SignUpInput {
  name: string
  email: string
  password: string
}

export interface ProfileInput {
  name: string
  email: string
  role: string
}

interface StoredUser extends AuthUser {
  salt: string
  passwordHash: string
}

const USERS_KEY = 'fintrack.auth.users.v1'
const SESSION_KEY = 'fintrack.auth.session.v1'
const PBKDF2_ITERATIONS = 120_000

export const DEMO_ACCOUNT = {
  name: 'Vedant Nikam',
  email: 'vedant.nikam@fintrack.io',
  password: 'FinTrack@2026',
  role: 'Administrator',
} as const

function readStorage(key: string) {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Storage can be unavailable in private browsing; the in-memory session still works.
  }
}

function removeStorage(key: string) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Ignore storage failures.
  }
}

function readUsers(): StoredUser[] {
  const raw = readStorage(USERS_KEY)
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as StoredUser[]) : []
  } catch {
    return []
  }
}

function writeUsers(users: StoredUser[]) {
  writeStorage(USERS_KEY, JSON.stringify(users))
}

function toPublicUser(user: StoredUser): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  }
}

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function hexToBytes(hex: string) {
  const bytes = new Uint8Array(hex.length / 2)
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16)
  }
  return bytes
}

function createSalt() {
  return globalThis.crypto.getRandomValues(new Uint8Array(16))
}

function createId(prefix: string) {
  const uuid = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  return `${prefix}_${uuid}`
}

async function derivePasswordHash(password: string, salt: Uint8Array<ArrayBuffer>) {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) {
    throw new Error('Secure password hashing is unavailable here. Open FinTrack over HTTPS or localhost and try again.')
  }
  const key = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITERATIONS },
    key,
    256,
  )
  return bytesToHex(new Uint8Array(bits))
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

let initialization: Promise<AuthUser | null> | null = null

async function restoreSession(): Promise<AuthUser | null> {
  let users = readUsers()

  if (!users.some((user) => user.email === DEMO_ACCOUNT.email)) {
    const salt = createSalt()
    const demoUser: StoredUser = {
      id: createId('usr'),
      name: DEMO_ACCOUNT.name,
      email: DEMO_ACCOUNT.email,
      role: DEMO_ACCOUNT.role,
      createdAt: new Date().toISOString(),
      salt: bytesToHex(salt),
      passwordHash: await derivePasswordHash(DEMO_ACCOUNT.password, salt),
    }
    users = [demoUser, ...users]
    writeUsers(users)
  }

  const sessionId = readStorage(SESSION_KEY)
  if (!sessionId) return null

  const user = users.find((item) => item.id === sessionId)
  if (!user) {
    removeStorage(SESSION_KEY)
    return null
  }
  return toPublicUser(user)
}

export function initializeAuth() {
  initialization ??= restoreSession()
  return initialization
}

export async function signInWithEmail(email: string, password: string): Promise<AuthUser> {
  const normalizedEmail = normalizeEmail(email)
  const users = readUsers()
  const user = users.find((item) => item.email === normalizedEmail)
  const invalidMessage = 'Incorrect email or password. Check your details and try again.'
  if (!user) throw new Error(invalidMessage)

  const passwordHash = await derivePasswordHash(password, hexToBytes(user.salt))
  if (passwordHash !== user.passwordHash) throw new Error(invalidMessage)

  writeStorage(SESSION_KEY, user.id)
  return toPublicUser(user)
}

export async function signUpWithEmail({ name, email, password }: SignUpInput): Promise<AuthUser> {
  const normalizedEmail = normalizeEmail(email)
  const users = readUsers()

  if (users.some((item) => item.email === normalizedEmail)) {
    throw new Error('An account with this email already exists. Log in instead.')
  }

  const salt = createSalt()
  const user: StoredUser = {
    id: createId('usr'),
    name: name.trim(),
    email: normalizedEmail,
    role: 'Administrator',
    createdAt: new Date().toISOString(),
    salt: bytesToHex(salt),
    passwordHash: await derivePasswordHash(password, salt),
  }

  writeUsers([...users, user])
  writeStorage(SESSION_KEY, user.id)
  return toPublicUser(user)
}

export function signOutUser() {
  removeStorage(SESSION_KEY)
}

export async function updateStoredProfile(patch: ProfileInput): Promise<AuthUser> {
  const sessionId = readStorage(SESSION_KEY)
  const users = readUsers()
  const index = users.findIndex((item) => item.id === sessionId)
  if (index === -1) {
    throw new Error('Your session has expired. Log in again to update your profile.')
  }

  const normalizedEmail = normalizeEmail(patch.email)
  if (users.some((item, itemIndex) => itemIndex !== index && item.email === normalizedEmail)) {
    throw new Error('That email is already used by another FinTrack account.')
  }

  const updated: StoredUser = {
    ...users[index],
    name: patch.name.trim(),
    email: normalizedEmail,
    role: patch.role,
  }
  const nextUsers = [...users]
  nextUsers[index] = updated
  writeUsers(nextUsers)
  return toPublicUser(updated)
}
