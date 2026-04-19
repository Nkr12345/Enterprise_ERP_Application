import api from './api';
export const clientsApi = {
  getAll:    (params) => api.get('/clients', { params }),
  getOne:    (id)     => api.get(`/clients/${id}`),
  create:    (data)   => api.post('/clients', data),
  update:    (id, data) => api.put(`/clients/${id}`, data),
  delete:    (id)     => api.delete(`/clients/${id}`),
  getLedger: (id, params) => api.get(`/clients/${id}/ledger`, { params }),
  updateCredit: (id, data) => api.put(`/clients/${id}/credit`, data),
  block:     (id, data) => api.post(`/clients/${id}/block`, data),
  export:    ()       => api.get('/clients/export', { responseType: 'blob' }),
};
