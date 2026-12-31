import { jwtDecode } from 'jwt-decode'
import { JSX, ReactNode, createContext, useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import { UNAUTHORIZED_EVENT } from '../api/Api'
import { login as loginApi } from '../api/Auth'
import { clearDrafts } from '../lib/draft'

export type Roles = 'user' | 'admin'

export interface User {
  id: number
  email: string
  exp: number
  roles: Array<Roles>
}

export interface IAuthContext {
  user?: User
  token: string
  error?: Error
  returnTo: string
  login: (email: string, password: string) => void
  logout: () => void
  renewSession: (password: string) => Promise<void>
}

const AuthContext = createContext<IAuthContext | undefined>(undefined)

function loadAuthFromStorage(): { user: User | undefined; token: string; error: Error | undefined } {
  const storedToken = localStorage.getItem('token')

  if (!storedToken) {
    return { user: undefined, token: '', error: undefined }
  }

  let user: User
  try {
    user = jwtDecode(storedToken) as User
  } catch (error) {
    return { user: undefined, token: '', error: error as Error }
  }

  const now = Math.floor(new Date().getTime() / 1000)
  if (user.exp > now) {
    return { user, token: storedToken, error: undefined }
  }

  return { user: undefined, token: '', error: undefined }
}

interface AuthState {
  user: User | undefined
  token: string
  errorState: { error: Error; pathname: string } | undefined
  loading: boolean
  returnTo: string
}

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>): JSX.Element {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const [state, setState] = useState<AuthState>(() => {
    const init = loadAuthFromStorage()
    return {
      user: init.user,
      token: init.token,
      errorState: init.error ? { error: init.error, pathname: '' } : undefined,
      loading: false,
      returnTo: location.pathname === '/login' ? '/' : location.pathname,
    }
  })

  // Error is automatically cleared when the user navigates to a different page
  const error = state.errorState?.pathname === location.pathname ? state.errorState.error : undefined

  const login = useCallback(
    (email: string, password: string) => {
      setState(prev => ({ ...prev, loading: true }))

      loginApi(email, password)
        .then(response => {
          localStorage.setItem('token', response.token)
          const user = jwtDecode(response.token) as User
          setState(prev => ({ ...prev, user, token: response.token, loading: false }))
          void navigate(state.returnTo)
        })
        .catch((error: Error) => {
          setState(prev => ({
            ...prev,
            errorState: { error, pathname: location.pathname },
            loading: false,
          }))
        })
    },
    [navigate, location.pathname, state.returnTo]
  )

  // Changing the password ends all sessions of the user, including this one
  const email = state.user?.email
  const renewSession = useCallback(
    async (password: string) => {
      if (!email) return

      try {
        const { token } = await loginApi(email, password)
        const user = jwtDecode(token) as User
        localStorage.setItem('token', token)
        setState(prev => ({ ...prev, user, token }))
      } catch {
        // The next request is rejected and leads to the login
      }
    },
    [email]
  )

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    clearDrafts()
    setState(prev => ({ ...prev, user: undefined, token: '', returnTo: '/' }))
    void navigate('/login')
  }, [navigate])

  useEffect(() => {
    const handleUnauthorized = (event: Event) => {
      // Ignore late responses to requests of a previous session
      if (state.token === '' || (event as CustomEvent<string | null>).detail !== `Bearer ${state.token}`) {
        return
      }

      // Another tab may have stored a new token already
      if (localStorage.getItem('token') === state.token) {
        localStorage.removeItem('token')
      }
      setState(prev => ({
        ...prev,
        user: undefined,
        token: '',
        errorState: { error: new Error(t('user.sessionExpired')), pathname: '/login' },
        returnTo: location.pathname,
      }))
    }

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)

    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
  }, [location.pathname, state.token, t])

  const memoedValue = useMemo(
    () => ({
      user: state.user,
      token: state.token,
      loading: state.loading,
      error,
      returnTo: state.returnTo,
      login,
      logout,
      renewSession,
    }),
    [state.user, state.token, state.loading, state.returnTo, error, login, logout, renewSession]
  )

  return <AuthContext.Provider value={memoedValue}>{children}</AuthContext.Provider>
}

export default AuthContext
