import { apiRequest } from './apiClient.js'

export const authService = {
  register(credentials) {
    return apiRequest('/auth/register', {
      method: 'POST',
      body: credentials,
      auth: false,
    })
  },

  login(credentials) {
    return apiRequest('/auth/login', {
      method: 'POST',
      body: credentials,
      auth: false,
    })
  },

  getCurrentUser() {
    return apiRequest('/auth/me')
  },
}
