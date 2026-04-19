import api from './api';
export const paymentsApi = {
  getAll:  (params) => api.get('/payments', { params }),
  create:  (data)   => api.post('/payments', data),
  bounce:  (id, d)  => api.post(`/payments/${id}/bounce`, d),
  getStats:()       => api.get('/payments/stats'),
};
