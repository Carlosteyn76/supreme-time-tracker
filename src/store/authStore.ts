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
    const { data: users, error } = await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .single()

    if (error || !users) {
      throw new Error('Invalid credentials')
    }

    const passwordMatch = password === users.password_hash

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
