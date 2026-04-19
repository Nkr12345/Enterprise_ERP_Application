import api from './api';
export const inventoryApi = {
  getAll:      (params) => api.get('/inventory', { params }),
  getOne:      (productId) => api.get(`/inventory/${productId}`),
  adjust:      (data)   => api.post('/inventory/adjust', data),
  transfer:    (data)   => api.post('/inventory/transfer', data),
  getLowStock: (params) => api.get('/inventory/low-stock', { params }),
  getMovements:(params) => api.get('/inventory/movements', { params }),
  getForecast: (id)     => api.get(`/inventory/forecast/${id}`),
};
