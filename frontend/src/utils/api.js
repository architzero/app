import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const auth = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
};

export const documents = {
  upload: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  list: () => api.get('/documents'),
  get: (id) => api.get(`/documents/${id}`),
  delete: (id) => api.delete(`/documents/${id}`),
  askQuestion: (docId, question) => api.post(`/documents/${docId}/qa`, { question }),
  getQAHistory: (docId) => api.get(`/documents/${docId}/qa-history`),
  compare: (doc1Id, doc2Id) => {
    const formData = new FormData();
    formData.append('doc1_id', doc1Id);
    formData.append('doc2_id', doc2Id);
    return api.post('/documents/compare', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const dashboard = {
  getStats: () => api.get('/dashboard/stats'),
};

export default api;