import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

export const customerService = {
  getAll: () => api.get('/customers').then(res => res.data),
  create: (data: any) => api.post('/customers', data).then(res => res.data),
};

export const documentService = {
  getAll: () => api.get('/documents').then(res => res.data),
  create: (data: any) => api.post('/documents', data).then(res => res.data),
  cancel: (id: number) => api.post(`/documents/${id}/cancel`).then(res => res.data),
  getDownloadUrl: (type: string, id: number) => `/api/pdf/${type}/${id}`,
};

export const businessService = {
  get: () => api.get('/business').then(res => res.data),
  update: (data: any) => api.put('/business', data).then(res => res.data),
};

export const auditService = {
  getAll: () => api.get('/audit-logs').then(res => res.data),
};

export const expenseService = {
  getAll: () => api.get('/expenses').then(res => res.data),
  create: (data: any) => api.post('/expenses', data).then(res => res.data),
};

export const reportService = {
  getSummary: () => api.get('/reports/summary').then(res => res.data),
};

export const authService = {
  getMe: () => api.get('/me').then(res => res.data),
};
