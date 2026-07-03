import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
  AuthenticationResponseJSON,
} from '@simplewebauthn/browser'
import { apiSlice } from '../api/apiSlice'
import type { User } from './authSlice'

type AuthResponse = { access: string; user: User }

export const webauthnApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    webauthnRegisterOptions: builder.mutation<PublicKeyCredentialCreationOptionsJSON, void>({
      query: () => ({ url: '/auth/webauthn/register/options/', method: 'POST' }),
    }),
    webauthnRegisterVerify: builder.mutation<
      void,
      { credential: RegistrationResponseJSON; device_name?: string }
    >({
      query: (body) => ({ url: '/auth/webauthn/register/verify/', method: 'POST', body }),
    }),
    webauthnLoginOptions: builder.mutation<PublicKeyCredentialRequestOptionsJSON, { email: string }>({
      query: (body) => ({ url: '/auth/webauthn/login/options/', method: 'POST', body }),
    }),
    webauthnLoginVerify: builder.mutation<AuthResponse, { credential: AuthenticationResponseJSON }>({
      query: (body) => ({ url: '/auth/webauthn/login/verify/', method: 'POST', body }),
    }),
  }),
})

export const {
  useWebauthnRegisterOptionsMutation,
  useWebauthnRegisterVerifyMutation,
  useWebauthnLoginOptionsMutation,
  useWebauthnLoginVerifyMutation,
} = webauthnApi
