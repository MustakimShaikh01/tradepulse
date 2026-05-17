import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AuthState {
  token:   string | null
  isAuth:  boolean
  login:   (token: string) => void
  logout:  () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token:  null,
      isAuth: false,
      login:  (token) => {
        localStorage.setItem('access_token', token)
        set({ token, isAuth: true })
      },
      logout: () => {
        localStorage.removeItem('access_token')
        set({ token: null, isAuth: false })
      },
    }),
    { name: 'auth-store' }
  )
)
