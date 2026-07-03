import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export type User = {
  id: number
  email: string
  display_name: string
  profile_picture: string | null
  is_staff: boolean
  theme_preference: 'system' | 'light' | 'dark'
  preferred_language: string
  date_joined: string
}

type AuthState = {
  accessToken: string | null
  user: User | null
  // Tracks whether we've attempted the initial silent-refresh-from-cookie yet,
  // so protected routes know not to redirect to /login before that resolves.
  bootstrapped: boolean
}

const initialState: AuthState = {
  accessToken: null,
  user: null,
  bootstrapped: false,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    credentialsSet(
      state,
      action: PayloadAction<{ access: string; user: User }>,
    ) {
      state.accessToken = action.payload.access
      state.user = action.payload.user
    },
    accessTokenSet(state, action: PayloadAction<string>) {
      state.accessToken = action.payload
    },
    userUpdated(state, action: PayloadAction<User>) {
      state.user = action.payload
    },
    loggedOut(state) {
      state.accessToken = null
      state.user = null
    },
    bootstrapFinished(state) {
      state.bootstrapped = true
    },
  },
})

export const { credentialsSet, accessTokenSet, userUpdated, loggedOut, bootstrapFinished } =
  authSlice.actions
export default authSlice.reducer
