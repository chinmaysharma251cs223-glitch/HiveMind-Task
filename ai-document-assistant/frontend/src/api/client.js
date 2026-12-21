import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('doc_assistant_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  register: (data) => api.post('/auth/register', data).then((r) => r.data),
  login: (data) => api.post('/auth/login', data).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

export const documentsAPI = {
  list: () => api.get('/documents').then((r) => r.data),
  upload: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api
      .post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  remove: (id) => api.delete(`/documents/${id}`),
  summarize: (id) => api.post(`/documents/${id}/summarize`).then((r) => r.data),
  generateFaqs: (id) => api.post(`/documents/${id}/faqs`).then((r) => r.data),
};

export const chatAPI = {
  listSessions: () => api.get('/chat/sessions').then((r) => r.data),
  createSession: (title = 'New Conversation') =>
    api.post('/chat/sessions', { title }).then((r) => r.data),
  getMessages: (sessionId) =>
    api.get(`/chat/sessions/${sessionId}/messages`).then((r) => r.data),
  deleteSession: (sessionId) => api.delete(`/chat/sessions/${sessionId}`),
  sendMessage: ({ sessionId, message, documentIds }) =>
    api
      .post('/chat/message', {
        session_id: sessionId || null,
        message,
        document_ids: documentIds || [],
      })
      .then((r) => r.data),
};

export default api;
