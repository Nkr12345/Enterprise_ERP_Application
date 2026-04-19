import api from './api';
export const purchaseApi = {
  getAll:     (params) => api.get('/purchase', { params }),
  getOne:     (id)     => api.get(`/purchase/${id}`),
  create:     (data)   => api.post('/purchase', data),
  update:     (id, d)  => api.put(`/purchase/${id}`, d),
  send:       (id)     => api.post(`/purchase/${id}/send`),
  receive:    (id, d)  => api.post(`/purchase/${id}/receive`, d),
  cancel:     (id)     => api.post(`/purchase/${id}/cancel`),
  getStats:   ()       => api.get('/purchase/stats'),
};
