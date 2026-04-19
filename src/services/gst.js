import api from './api';
export const gstApi = {
  getGSTR1:       (params)   => api.get('/gst/gstr1', { params }),
  getGSTR3B:      (params)   => api.get('/gst/gstr3b', { params }),
  getHSNSummary:  (params)   => api.get('/gst/hsn-summary', { params }),
  generateIRN:    (invoiceId)=> api.post('/gst/irn/generate', { invoice_id: invoiceId }),
  cancelIRN:      (data)     => api.post('/gst/irn/cancel', data),
};
