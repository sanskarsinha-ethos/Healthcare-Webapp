import axios from 'axios'

const api = axios.create({ baseURL: '' }) // Vite proxy handles /api → :8000

// Attach JWT on every request
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('healthai_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

// Auto-logout on 401
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('healthai_token')
      localStorage.removeItem('healthai_user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export const authAPI = {
  register: data => api.post('/api/auth/register', data),
  login:    data => api.post('/api/auth/login',    data),
}

export const skinAPI = {
  predict: formData => api.post('/api/skin/predict', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30_000,
  }),
}

export const cdssAPI = {
  predict:    data => api.post('/api/cdss/predict', data),
  unlearn:    data => api.post('/api/cdss/unlearn', data),
  auditLog:   ()   => api.get('/api/cdss/audit-log'),
}

export default api
