import { create } from 'zustand'
import { User } from '../types'
import { supabase } from '../lib/supabase'

interface AuthState {
  user: User | null
  loading: boolean
  setUser: (user: User | null) => void
  setLoading: (loading: boolean) => void
  signIn: (username: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  checkAuth: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ loading }),
  
  signIn: async (username: string, password: string) => {
    console.log('Attempting login for username:', username)
    console.log('Supabase URL:', import.meta.env.VITE_SUPABASE_URL)
    
    const { data: users, error } = await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .single()

    console.log('Query result:', { users, error })

    if (error || !users) {
      console.error('Login error:', error)
      throw new Error('Invalid credentials')
    }

    console.log('User found:', users.username)
    console.log('Password from DB:', users.password_hash)
    console.log('Password entered:', password)
    
    const passwordMatch = password === users.password_hash

    console.log('Password match:', passwordMatch)

    if (!passwordMatch) {
      throw new Error('Invalid credentials')
    }

    set({ user: users })
  },

  signOut: async () => {
    set({ user: null })
  },

  checkAuth: async () => {
    set({ loading: false })
  },
}))
