import api from './api';
export const vendorsApi = {
  getAll:  (params) => api.get('/vendors', { params }),
  getOne:  (id)     => api.get(`/vendors/${id}`),
  create:  (data)   => api.post('/vendors', data),
  update:  (id, d)  => api.put(`/vendors/${id}`, d),
};
