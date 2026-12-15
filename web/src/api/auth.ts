import { request } from './http'

export function register(email: string, password: string) {
  return request<null>('POST', '/api/auth/register', { email, password })
}

// useCookies asks for a cookie that lasts, so you stay signed in after closing the app.
export function signIn(email: string, password: string) {
  return request<null>('POST', '/api/auth/login?useCookies=true', { email, password })
}

export function signOut() {
  return request<null>('POST', '/api/auth/logout')
}

export function getAccount() {
  return request<{ email: string }>('GET', '/api/auth/manage/info')
}
