import {
  clearStoredToken,
  getSessionExpiry,
  getStoredToken,
  isTokenExpired,
  setStoredToken,
} from './authToken'

const now = () => Math.floor(Date.now() / 1000)
const jwt = (exp: number) => `h.${btoa(JSON.stringify({ exp }))}.s`

describe('authToken', () => {
  afterEach(() => {
    clearStoredToken()
  })

  it('returns null when no token is stored', () => {
    expect(getStoredToken()).toBeNull()
  })

  it('stores and retrieves a token', () => {
    setStoredToken('abc.def.ghi')
    expect(getStoredToken()).toBe('abc.def.ghi')
  })

  it('clears a stored token', () => {
    setStoredToken('abc.def.ghi')
    clearStoredToken()
    expect(getStoredToken()).toBeNull()
  })

  it('takes the session lifetime from the refresh token', () => {
    const access = jwt(now() + 900)
    const refresh = jwt(now() + 604800)
    expect(getSessionExpiry(access, refresh)).toBe(now() + 604800)
    expect(getSessionExpiry(access, null)).toBe(now() + 900)
  })

  it('treats a token near its expiry as expired, but not an unreadable one', () => {
    expect(isTokenExpired(jwt(now() + 10))).toBe(true)
    expect(isTokenExpired(jwt(now() + 900))).toBe(false)
    expect(isTokenExpired('not-a-jwt')).toBe(false)
  })
})
