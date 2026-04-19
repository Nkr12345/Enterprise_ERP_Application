import api from './api';
export const invoicesApi = {
  getAll:    (params) => api.get('/invoices', { params }),
  getOne:    (id)     => api.get(`/invoices/${id}`),
  create:    (data)   => api.post('/invoices', data),
  update:    (id, data) => api.put(`/invoices/${id}`, data),
  finalize:  (id)     => api.post(`/invoices/${id}/finalize`),
  send:      (id, data) => api.post(`/invoices/${id}/send`, data),
  cancel:    (id, data) => api.post(`/invoices/${id}/cancel`, data),
  getStats:  (params) => api.get('/invoices/stats', { params }),
  getPDF:    (id)     => api.get(`/invoices/${id}/pdf`, { responseType: 'blob' }),
};
