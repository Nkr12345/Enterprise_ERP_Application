import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import toast from 'react-hot-toast';

const GST_RATES = [0, 5, 12, 18, 28];
const empty = () => ({ product_id: '', product_name: '', hsn_code: '', unit: 'NOS', qty: 1, rate: 0, discount: 0, gst_rate: 18 });

const roundTwo = n => Math.round((n + Number.EPSILON) * 100) / 100;

export default function CreateInvoice() {
  const navigate    = useNavigate();
  const { id }      = useParams();
  const isEdit      = !!id;

  const [header, setHeader] = useState({
    client_id: '', invoice_date: new Date().toISOString().split('T')[0],
    due_date: '', payment_terms: 45, place_of_supply: '32',
    client_po_ref: '', customer_note: '',
    bank_name: 'State Bank of India', account_number: '38291847562',
    ifsc_code: 'SBIN0070427', upi_id: 'vkcplastomers@sbi',
  });
  const [items,   setItems]   = useState([empty()]);
  const [client,  setClient]  = useState(null);
  const [saving,  setSaving]  = useState(false);
  const [status,  setStatus]  = useState('Draft');

  // Load clients
  const { data: clientsData } = useQuery({
    queryKey: ['clients-dropdown'],
    queryFn:  () => api.get('/clients', { params: { per_page: 200 } }).then(r => r.data.data),
  });

  // Load products
  const { data: productsData } = useQuery({
    queryKey: ['products-dropdown'],
    queryFn:  () => api.get('/products', { params: { per_page: 200 } }).then(r => r.data.data),
  });

  // Auto-calculate due date from payment terms
  useEffect(() => {
    if (header.invoice_date && header.payment_terms) {
      const d = new Date(header.invoice_date);
      d.setDate(d.getDate() + parseInt(header.payment_terms));
      setHeader(h => ({ ...h, due_date: d.toISOString().split('T')[0] }));
    }
  }, [header.invoice_date, header.payment_terms]);

  // Load client details on select
  const handleClientChange = async (clientId) => {
    setHeader(h => ({ ...h, client_id: clientId }));
    if (!clientId) { setClient(null); return; }
    try {
      const r = await api.get(`/clients/${clientId}`);
      setClient(r.data.data.client);
      setHeader(h => ({ ...h, payment_terms: r.data.data.client.payment_terms || 45,
        place_of_supply: r.data.data.client.state_code || '32' }));
    } catch (_) {}
  };

  // Load product on select
  const handleProductChange = (idx, productId) => {
    const prod = productsData?.find(p => p.id === parseInt(productId));
    if (!prod) return;
    const newItems = [...items];
    newItems[idx] = { ...newItems[idx], product_id: productId, product_name: prod.product_name,
      hsn_code: prod.hsn_code, unit: prod.unit, rate: prod.standard_selling_price, gst_rate: prod.gst_rate };
    setItems(newItems);
  };

  const updateItem = (idx, field, val) => {
    const newItems = [...items];
    newItems[idx] = { ...newItems[idx], [field]: val };
    setItems(newItems);
  };

  const addItem    = () => setItems(i => [...i, empty()]);
  const removeItem = idx => { if (items.length > 1) setItems(i => i.filter((_, x) => x !== idx)); };

  // Calculations
  const isIntra = header.place_of_supply === '32';
  const calcItem = (item) => {
    const qty = parseFloat(item.qty) || 0, rate = parseFloat(item.rate) || 0;
    const disc = parseFloat(item.discount) || 0, gstR = parseFloat(item.gst_rate) || 0;
    const line = roundTwo(qty * rate);
    const discAmt = roundTwo(line * disc / 100);
    const taxable = roundTwo(line - discAmt);
    const cgst = isIntra ? roundTwo(taxable * gstR / 200) : 0;
    const sgst = isIntra ? roundTwo(taxable * gstR / 200) : 0;
    const igst = !isIntra ? roundTwo(taxable * gstR / 100) : 0;
    return { line, discAmt, taxable, cgst, sgst, igst, gstTotal: cgst + sgst + igst, total: roundTwo(taxable + cgst + sgst + igst) };
  };

  const totals = items.reduce((acc, item) => {
    const c = calcItem(item);
    return { subtotal: acc.subtotal + c.line, discount: acc.discount + c.discAmt,
      taxable: acc.taxable + c.taxable, cgst: acc.cgst + c.cgst,
      sgst: acc.sgst + c.sgst, igst: acc.igst + c.igst, grand: acc.grand + c.total };
  }, { subtotal: 0, discount: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0, grand: 0 });

  const roundOff = roundTwo(Math.round(totals.grand) - totals.grand);
  const grandTotal = roundTwo(totals.grand + roundOff);

  // Credit check
  const creditUsed = client ? parseFloat(client.credit_used) : 0;
  const creditLimit = client ? parseFloat(client.credit_limit) : 0;
  const newOutstanding = creditUsed + grandTotal;
  const creditPct = creditLimit > 0 ? Math.min(100, (newOutstanding / creditLimit) * 100) : 0;

  const handleSave = async (finalizeAfter = false) => {
    if (!header.client_id) { toast.error('Please select a client'); return; }
    if (!header.invoice_date || !header.due_date) { toast.error('Invoice and due date required'); return; }
    if (items.some(i => !i.product_name || !i.qty || !i.rate)) { toast.error('All items must have name, qty and rate'); return; }

    setSaving(true);
    try {
      const payload = {
        ...header,
        items: items.map((item, idx) => {
          const c = calcItem(item);
          return { ...item, sl_no: idx + 1, discount_amt: c.discAmt, taxable_amt: c.taxable,
            cgst_amt: c.cgst, sgst_amt: c.sgst, igst_amt: c.igst, line_total: c.total };
        }),
        supply_type:     isIntra ? 'intra' : 'inter',
        branch_id:       1,
        subtotal:        roundTwo(totals.subtotal),
        discount_amount: roundTwo(totals.discount),
        taxable_amount:  roundTwo(totals.taxable),
        cgst_amount:     roundTwo(totals.cgst),
        sgst_amount:     roundTwo(totals.sgst),
        igst_amount:     roundTwo(totals.igst),
        total_gst:       roundTwo(totals.cgst + totals.sgst + totals.igst),
        round_off:       roundOff,
        grand_total:     grandTotal,
      };

      const res = isEdit
        ? await api.put(`/invoices/${id}`, payload)
        : await api.post('/invoices', payload);

      const inv = res.data.data.invoice;
      toast.success(`Invoice ${inv.invoice_number} saved!`);

      if (finalizeAfter) {
        await api.post(`/invoices/${inv.id}/finalize`);
        toast.success('Invoice finalized! IRN generation in progress.');
        setStatus('Finalized');
      }

      if (!isEdit) navigate(`/invoices`);
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to save invoice');
    } finally {
      setSaving(false);
    }
  };

  const fmtNum = n => roundTwo(n).toLocaleString('en-IN', { minimumFractionDigits: 2 });

  return (
    <div className="flex gap-5 min-h-full">
      {/* Main form */}
      <div className="flex-1 space-y-4 min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl text-navy-900">{isEdit ? 'Edit Invoice' : 'Create Invoice'}</h1>
            <p className="text-sm text-gray-400 mt-0.5">
              Status: <span className={`font-semibold ${status === 'Finalized' ? 'text-green-700' : status === 'Draft' ? 'text-orange-600' : 'text-blue-700'}`}>{status}</span>
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => navigate('/invoices')} className="btn-outline text-sm px-4 py-2">← Back</button>
            <button onClick={() => handleSave(false)} disabled={saving} className="btn-outline text-sm px-4 py-2">💾 Save Draft</button>
            <button onClick={() => handleSave(false)} disabled={saving} className="btn-primary text-sm px-4 py-2">📧 Send</button>
            <button onClick={() => handleSave(true)} disabled={saving}
                    className="btn-gold text-sm px-4 py-2">
              {saving ? '⏳ Saving...' : '✅ Finalize & IRN'}
            </button>
          </div>
        </div>

        {/* Invoice details */}
        <div className="card p-5">
          <div className="font-semibold text-sm text-navy-900 mb-4">📄 Invoice Details</div>
          <div className="grid grid-cols-4 gap-4">
            <div>
              <label className="form-label">Invoice Date *</label>
              <input type="date" className="form-input" value={header.invoice_date}
                     onChange={e => setHeader(h => ({ ...h, invoice_date: e.target.value }))} />
            </div>
            <div>
              <label className="form-label">Payment Terms</label>
              <select className="form-input" value={header.payment_terms}
                      onChange={e => setHeader(h => ({ ...h, payment_terms: e.target.value }))}>
                {[0,15,30,45,60,90].map(d => <option key={d} value={d}>{d === 0 ? 'Immediate' : `Net ${d}`}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Due Date *</label>
              <input type="date" className="form-input" value={header.due_date}
                     onChange={e => setHeader(h => ({ ...h, due_date: e.target.value }))} />
            </div>
            <div>
              <label className="form-label">Client PO Ref.</label>
              <input type="text" className="form-input font-mono" placeholder="MF/PO/08547"
                     value={header.client_po_ref} onChange={e => setHeader(h => ({ ...h, client_po_ref: e.target.value }))} />
            </div>
          </div>
        </div>

        {/* Client */}
        <div className="card p-5">
          <div className="font-semibold text-sm text-navy-900 mb-4">👥 Client Details</div>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="form-label">Select Client *</label>
              <select className="form-input" value={header.client_id} onChange={e => handleClientChange(e.target.value)}>
                <option value="">— Search or select client —</option>
                {clientsData?.map(c => <option key={c.id} value={c.id}>{c.company_name} ({c.gstin || 'No GSTIN'})</option>)}
              </select>
              {client && (
                <div className="mt-2 p-3 rounded-xl bg-gold-50 border border-gold-200">
                  <div className="flex flex-wrap gap-4 text-xs">
                    <span><span className="text-gray-500">GSTIN:</span> <span className="font-mono font-semibold">{client.gstin}</span></span>
                    <span><span className="text-gray-500">State:</span> <span className="font-semibold">{client.state_name} ({client.state_code})</span></span>
                    <span><span className="text-gray-500">Terms:</span> <span className="font-semibold">Net {client.payment_terms}</span></span>
                  </div>
                  {creditLimit > 0 && (
                    <div className="mt-2">
                      <div className="flex justify-between text-xs text-gray-500 mb-1">
                        <span>Credit Usage after this invoice</span>
                        <span className={`font-semibold ${creditPct >= 90 ? 'text-red-600' : creditPct >= 75 ? 'text-orange-600' : 'text-green-700'}`}>
                          {creditPct.toFixed(0)}% — ₹{fmtNum(newOutstanding)} / ₹{fmtNum(creditLimit)}
                        </span>
                      </div>
                      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all"
                             style={{ width: `${Math.min(100, creditPct)}%`, background: creditPct >= 90 ? '#C0392B' : creditPct >= 75 ? '#E07B39' : '#1A7A4A' }} />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div>
              <label className="form-label">Place of Supply *</label>
              <select className="form-input" value={header.place_of_supply}
                      onChange={e => setHeader(h => ({ ...h, place_of_supply: e.target.value }))}>
                <option value="32">Kerala (32) — CGST + SGST</option>
                <option value="27">Maharashtra (27) — IGST</option>
                <option value="07">Delhi (07) — IGST</option>
                <option value="29">Karnataka (29) — IGST</option>
                <option value="33">Tamil Nadu (33) — IGST</option>
                <option value="export">Export — Zero Rated</option>
              </select>
            </div>
            <div>
              <label className="form-label">Supply Type</label>
              <div className="form-input bg-gray-50 text-gray-600 font-semibold">
                {isIntra ? '🟢 Intra-State → CGST + SGST' : '🔵 Inter-State → IGST Only'}
              </div>
            </div>
          </div>
        </div>

        {/* Line items */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="font-semibold text-sm text-navy-900">📦 Items ({items.length})</div>
            <div className="flex gap-2">
              <button onClick={addItem} className="btn-outline text-xs px-3 py-1.5">+ Add Item</button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full" style={{ minWidth: '900px' }}>
              <thead>
                <tr className="bg-navy-900">
                  {['#', 'Product', 'HSN', 'Unit', 'Qty', 'Rate ₹', 'Disc %', 'GST %', 'Amount ₹', ''].map(h => (
                    <th key={h} className="px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => {
                  const c = calcItem(item);
                  return (
                    <tr key={idx} className="border-t border-gray-50 hover:bg-gray-50/50">
                      <td className="px-3 py-2">
                        <div className="w-6 h-6 rounded-md bg-gray-100 flex items-center justify-center text-xs font-mono text-gray-500">{idx + 1}</div>
                      </td>
                      <td className="px-3 py-2" style={{ minWidth: '180px' }}>
                        <select className="w-full text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-gray-50 outline-none focus:border-gold-500"
                                value={item.product_id} onChange={e => handleProductChange(idx, e.target.value)}>
                          <option value="">Select product...</option>
                          {productsData?.map(p => <option key={p.id} value={p.id}>{p.product_name}</option>)}
                        </select>
                        {!item.product_id && (
                          <input type="text" placeholder="Or type product name" className="w-full text-xs border-0 border-b border-gray-200 px-0 py-1 mt-1 bg-transparent outline-none focus:border-gold-500"
                                 value={item.product_name} onChange={e => updateItem(idx, 'product_name', e.target.value)} />
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <input type="text" className="w-20 text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-gray-50 outline-none focus:border-gold-500 font-mono"
                               value={item.hsn_code} onChange={e => updateItem(idx, 'hsn_code', e.target.value)} placeholder="HSN" />
                      </td>
                      <td className="px-3 py-2">
                        <select className="w-16 text-xs border border-gray-200 rounded-lg px-1 py-1.5 bg-gray-50 outline-none focus:border-gold-500"
                                value={item.unit} onChange={e => updateItem(idx, 'unit', e.target.value)}>
                          {['NOS','KG','MTR','LTR','BOX','SET','PKT'].map(u => <option key={u}>{u}</option>)}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <input type="number" min="0" className="w-20 text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-gray-50 outline-none focus:border-gold-500 font-mono text-right"
                               value={item.qty} onChange={e => updateItem(idx, 'qty', e.target.value)} />
                      </td>
                      <td className="px-3 py-2">
                        <input type="number" min="0" step="0.01" className="w-24 text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-gray-50 outline-none focus:border-gold-500 font-mono text-right"
                               value={item.rate} onChange={e => updateItem(idx, 'rate', e.target.value)} />
                      </td>
                      <td className="px-3 py-2">
                        <input type="number" min="0" max="100" className="w-16 text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-gray-50 outline-none focus:border-gold-500 font-mono text-right"
                               value={item.discount} onChange={e => updateItem(idx, 'discount', e.target.value)} />
                      </td>
                      <td className="px-3 py-2">
                        <select className="w-16 text-xs border border-gray-200 rounded-lg px-1 py-1.5 bg-gray-50 outline-none focus:border-gold-500 font-mono"
                                value={item.gst_rate} onChange={e => updateItem(idx, 'gst_rate', e.target.value)}>
                          {GST_RATES.map(r => <option key={r} value={r}>{r}%</option>)}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <div className="text-xs font-mono font-bold text-navy-900 text-right">₹ {fmtNum(c.total)}</div>
                        {item.discount > 0 && <div className="text-[10px] text-green-600 text-right">-₹{fmtNum(c.discAmt)}</div>}
                      </td>
                      <td className="px-3 py-2">
                        <button onClick={() => removeItem(idx)} className="text-gray-300 hover:text-red-500 transition-colors text-sm">🗑</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 border-t border-gray-100 flex gap-3">
            <button onClick={addItem} className="text-xs text-gold-600 hover:text-gold-700 font-semibold transition-colors">+ Add Line Item</button>
            <span className="text-gray-300">|</span>
            <button className="text-xs text-gray-400 hover:text-navy-900 transition-colors">📋 From Catalog</button>
            <span className="text-gray-300">|</span>
            <button className="text-xs text-gray-400 hover:text-navy-900 transition-colors">📷 Scan Barcode</button>
          </div>
        </div>

        {/* Notes */}
        <div className="card p-5">
          <div className="font-semibold text-sm text-navy-900 mb-4">📝 Notes & Terms</div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Customer Note (printed on invoice)</label>
              <textarea className="form-input" rows={3} value={header.customer_note}
                        onChange={e => setHeader(h => ({ ...h, customer_note: e.target.value }))}
                        placeholder="Thank you for your business!" />
            </div>
            <div>
              <label className="form-label">Internal Notes (not shown to client)</label>
              <textarea className="form-input" rows={3} placeholder="Internal reference..." />
            </div>
          </div>
        </div>
      </div>

      {/* Summary sidebar */}
      <div className="w-72 flex-shrink-0">
        <div className="sticky top-6 space-y-4">
          {/* Totals */}
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <div className="font-semibold text-sm text-navy-900">Amount Summary</div>
            </div>
            <div className="px-5 py-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Subtotal</span><span className="font-mono">₹ {fmtNum(totals.subtotal)}</span></div>
              {totals.discount > 0 && <div className="flex justify-between text-green-700"><span>Discount</span><span className="font-mono">- ₹ {fmtNum(totals.discount)}</span></div>}
              <div className="flex justify-between"><span className="text-gray-500">Taxable</span><span className="font-mono">₹ {fmtNum(totals.taxable)}</span></div>
            </div>
            <div className="px-5 py-4 border-t border-gray-100 space-y-1.5">
              <div className="font-semibold text-xs text-navy-900 uppercase tracking-widest mb-2">GST Breakdown</div>
              <div className="bg-gray-50 rounded-xl overflow-hidden">
                {isIntra ? (
                  <>
                    <div className="flex justify-between px-3 py-2 text-xs border-b border-gray-100"><span className="text-gray-500">CGST @ 9%</span><span className="font-mono">₹ {fmtNum(totals.cgst)}</span></div>
                    <div className="flex justify-between px-3 py-2 text-xs border-b border-gray-100"><span className="text-gray-500">SGST @ 9%</span><span className="font-mono">₹ {fmtNum(totals.sgst)}</span></div>
                  </>
                ) : (
                  <div className="flex justify-between px-3 py-2 text-xs border-b border-gray-100"><span className="text-gray-500">IGST @ 18%</span><span className="font-mono">₹ {fmtNum(totals.igst)}</span></div>
                )}
                <div className="flex justify-between px-3 py-2 text-xs bg-navy-900">
                  <span className="text-white/70 font-semibold">Total GST</span>
                  <span className="font-mono font-bold text-gold-500">₹ {fmtNum(totals.cgst + totals.sgst + totals.igst)}</span>
                </div>
              </div>
            </div>
            {roundOff !== 0 && (
              <div className="px-5 pb-2 flex justify-between text-xs"><span className="text-gray-400">Round off</span><span className="font-mono text-gray-500">{roundOff > 0 ? '+' : ''}₹ {fmtNum(roundOff)}</span></div>
            )}
            <div className="bg-navy-900 px-5 py-4">
              <div className="text-xs uppercase tracking-widest text-white/50 mb-1">Invoice Total</div>
              <div className="font-display text-2xl text-gold-500">₹ {Math.round(grandTotal).toLocaleString('en-IN')}</div>
            </div>

            <div className="px-5 py-4 space-y-2">
              <button onClick={() => handleSave(true)} disabled={saving}
                      className="btn-gold w-full justify-center text-sm py-3 font-bold">
                {saving ? '⏳ Processing...' : '✅ Finalize & Generate IRN'}
              </button>
              <button onClick={() => handleSave(false)} disabled={saving}
                      className="btn-primary w-full justify-center text-sm py-2.5">
                📧 Save & Send to Client
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button className="btn-outline text-xs py-2 justify-center">💬 WhatsApp</button>
                <button className="btn-outline text-xs py-2 justify-center">👁 Preview</button>
              </div>
            </div>
          </div>

          {/* Payment info */}
          <div className="card p-4">
            <div className="font-semibold text-xs text-navy-900 mb-3">💳 Payment Info on Invoice</div>
            <div className="space-y-2 text-xs">
              <div><div className="form-label">Bank</div><input className="form-input text-xs py-1.5" value={header.bank_name} onChange={e => setHeader(h => ({ ...h, bank_name: e.target.value }))} /></div>
              <div><div className="form-label">Account No.</div><input className="form-input text-xs py-1.5 font-mono" value={header.account_number} onChange={e => setHeader(h => ({ ...h, account_number: e.target.value }))} /></div>
              <div><div className="form-label">IFSC</div><input className="form-input text-xs py-1.5 font-mono" value={header.ifsc_code} onChange={e => setHeader(h => ({ ...h, ifsc_code: e.target.value }))} /></div>
              <div><div className="form-label">UPI ID</div><input className="form-input text-xs py-1.5 font-mono" value={header.upi_id} onChange={e => setHeader(h => ({ ...h, upi_id: e.target.value }))} /></div>
              <div className="flex items-center gap-2 p-2 rounded-lg bg-gold-50 border border-gold-200">
                <span>📱</span><span className="text-gray-500">QR code auto-generated on invoice</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
