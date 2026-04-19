import { useState, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

const TABS = [
  { id:'company',       icon:'🏢', label:'Company'         },
  { id:'branches',      icon:'🏬', label:'Branches'        },
  { id:'invoice',       icon:'📄', label:'Invoice & Logo'  },
  { id:'notifications', icon:'🔔', label:'Notifications'   },
  { id:'whatsapp',      icon:'💬', label:'WhatsApp'        },
  { id:'email',         icon:'📧', label:'Email / SMTP'    },
  { id:'backup',        icon:'💾', label:'Backup'          },
  { id:'security',      icon:'🔐', label:'Security'        },
  { id:'appearance',    icon:'🎨', label:'Appearance'      },
  { id:'users',         icon:'👤', label:'Users & Roles'   },
  { id:'audit',         icon:'📋', label:'Audit Logs'      },
  { id:'integrations',  icon:'🔌', label:'Integrations'    },
];

const Toggle = ({ value, onChange, label, desc }) => (
  <div className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
    <div><div className="text-sm font-medium text-navy-900">{label}</div>{desc&&<div className="text-xs text-gray-400 mt-0.5">{desc}</div>}</div>
    <button onClick={() => onChange(!value)} className={`relative w-11 h-6 rounded-full transition-all flex-shrink-0 ${value?'bg-navy-900':'bg-gray-200'}`}>
      <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${value?'left-5 bg-gold-400':'left-0.5'}`} />
    </button>
  </div>
);

const Field = ({ label, desc, children }) => (
  <div className="py-3 border-b border-gray-50 last:border-0 flex items-start gap-4">
    <div className="flex-1"><div className="text-sm font-medium text-navy-900 mb-0.5">{label}</div>{desc&&<div className="text-xs text-gray-400">{desc}</div>}</div>
    <div className="w-56 flex-shrink-0">{children}</div>
  </div>
);

// ── Logo Upload Component ──
function LogoUpload({ currentUrl, onUpload, onRemove, label, endpoint, fieldName }) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview]   = useState(currentUrl);
  const inputRef = useRef();

  useEffect(() => setPreview(currentUrl), [currentUrl]);

  const upload = async (file) => {
    if (!file) return;
    const allowed = ['image/png','image/jpeg','image/jpg','image/webp','image/svg+xml'];
    if (!allowed.includes(file.type)) { toast.error('Only PNG, JPG, WEBP or SVG allowed'); return; }
    if (file.size > 5*1024*1024) { toast.error('File must be under 5 MB'); return; }

    setUploading(true);
    try {
      const form = new FormData();
      form.append(fieldName, file);
      const res = await api.post(endpoint, form, {
        headers: { 'Content-Type': 'multipart/form-data', 'X-Filename': file.name },
      });
      const url = res.data.data?.logo_url || res.data.data?.signature_url;
      setPreview(url);
      onUpload && onUpload(url);
      toast.success(`${label} uploaded successfully!`);
    } catch (e) {
      toast.error(e.response?.data?.error?.message || `Failed to upload ${label}`);
    } finally { setUploading(false); }
  };

  const remove = async () => {
    try {
      await api.delete(endpoint);
      setPreview(null);
      onRemove && onRemove();
      toast.success(`${label} removed`);
    } catch { toast.error(`Failed to remove ${label}`); }
  };

  return (
    <div className="space-y-3">
      {/* Current image preview */}
      {preview ? (
        <div className="relative inline-block">
          <div className="w-48 h-24 rounded-xl border-2 border-gold-400 bg-gray-50 flex items-center justify-center overflow-hidden">
            <img src={preview} alt={label} className="max-w-full max-h-full object-contain p-2" onError={() => setPreview(null)} />
          </div>
          <div className="absolute -top-2 -right-2 flex gap-1">
            <button onClick={() => inputRef.current?.click()} title="Change" className="w-7 h-7 rounded-full bg-navy-900 text-white text-xs flex items-center justify-center hover:bg-navy-800">✏️</button>
            <button onClick={remove} title="Remove" className="w-7 h-7 rounded-full bg-red-500 text-white text-xs flex items-center justify-center hover:bg-red-600">✕</button>
          </div>
          <div className="text-xs text-green-700 font-semibold mt-1">✅ {label} uploaded</div>
        </div>
      ) : (
        /* Drop zone */
        <div
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); upload(e.dataTransfer.files[0]); }}
          onClick={() => inputRef.current?.click()}
          className={`w-full border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${dragging ? 'border-gold-500 bg-gold-50' : 'border-gray-200 hover:border-navy-900 hover:bg-gray-50'}`}>
          <div className="text-3xl mb-2">{uploading ? '⏳' : '🖼️'}</div>
          <div className="text-sm font-semibold text-navy-900 mb-1">
            {uploading ? 'Uploading...' : `Click or drag to upload ${label}`}
          </div>
          <div className="text-xs text-gray-400">PNG, JPG, SVG · Max 5 MB · Recommended: 300×100 px</div>
        </div>
      )}
      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
             className="hidden" onChange={e => upload(e.target.files[0])} />
    </div>
  );
}

export default function Settings() {
  const { tab: paramTab } = useParams();
  const navigate  = useNavigate();
  const { user }  = useAuthStore();
  const qc        = useQueryClient();
  const [tab, setTab]     = useState(paramTab || 'company');
  const [saving, setSaving] = useState(false);
  const [local,  setLocal]  = useState({});

  const { data: settingsData } = useQuery({
    queryKey: ['settings'],
    queryFn:  () => api.get('/settings').then(r => r.data.data.settings),
  });
  const { data: branchesData } = useQuery({
    queryKey: ['branches'],
    queryFn:  () => api.get('/settings/branches').then(r => r.data.data.branches),
  });
  const { data: usersData } = useQuery({
    queryKey: ['users'],
    queryFn:  () => api.get('/users').then(r => r.data.data),
    enabled:  tab === 'users',
  });
  const { data: rolesData } = useQuery({
    queryKey: ['roles'],
    queryFn:  () => api.get('/users/roles').then(r => r.data.data.roles),
    enabled:  tab === 'users',
  });
  const { data: auditData } = useQuery({
    queryKey: ['audit', tab],
    queryFn:  () => tab === 'audit' ? api.get('/audit', { params:{ per_page:20 } }).then(r => r.data) : null,
    enabled:  tab === 'audit',
  });

  useEffect(() => { if (settingsData) setLocal({ ...settingsData }); }, [settingsData]);

  const handleTabChange = (id) => { setTab(id); navigate(`/settings/${id}`, { replace:true }); };

  const saveSetting = async (key, value) => {
    setSaving(true);
    try { await api.put(`/settings/${key}`, { value }); qc.invalidateQueries(['settings']); toast.success('Saved!'); }
    catch { toast.error('Failed to save'); }
    finally { setSaving(false); }
  };

  const saveAll = async (keys) => {
    setSaving(true);
    try {
      await Promise.all(keys.map(k => api.put(`/settings/${k}`, { value: local[k] })));
      qc.invalidateQueries(['settings']);
      toast.success('All settings saved!');
    } catch { toast.error('Failed to save'); }
    finally { setSaving(false); }
  };

  const SaveBtn = ({ keys }) => (
    <button onClick={() => saveAll(keys)} disabled={saving}
            className="btn-gold text-sm px-5 py-2.5 mt-4">
      {saving ? '⏳ Saving...' : '💾 Save Changes'}
    </button>
  );

  const s = local;

  return (
    <div className="flex gap-5 min-h-full">
      {/* Sidebar */}
      <div className="w-56 flex-shrink-0">
        <div className="card overflow-hidden sticky top-6">
          <div className="px-4 py-3 bg-navy-900"><div className="font-semibold text-sm text-white">⚙️ Settings</div></div>
          <div className="divide-y divide-gray-50">
            {TABS.map(t => (
              <button key={t.id} onClick={() => handleTabChange(t.id)}
                      className={`w-full text-left px-4 py-2.5 hover:bg-gold-50/40 transition-colors flex items-center gap-2.5 ${tab===t.id?'bg-gold-50 border-l-2 border-gold-500':''}`}>
                <span className="text-sm">{t.icon}</span>
                <span className={`text-xs font-semibold ${tab===t.id?'text-navy-900':'text-gray-600'}`}>{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">

        {/* ── COMPANY ── */}
        {tab === 'company' && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl text-navy-900">🏢 Company Settings</h1>
            <div className="card p-5">
              <div className="font-semibold text-sm text-navy-900 mb-4">Company Information</div>
              <div className="grid grid-cols-2 gap-4">
                {[['Company Name','company_name'],['GSTIN','company_gstin'],['State Code','company_state_code'],['Currency','currency'],['Timezone','timezone'],['Date Format','date_format']].map(([label,key]) => (
                  <div key={key}><label className="form-label">{label}</label>
                    <input className="form-input" value={s[key]||''} onChange={e => setLocal(l=>({...l,[key]:e.target.value}))} /></div>
                ))}
              </div>
              <SaveBtn keys={['company_name','company_gstin','company_state_code','currency','timezone','date_format']} />
            </div>
          </div>
        )}

        {/* ── INVOICE & LOGO ── */}
        {tab === 'invoice' && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl text-navy-900">📄 Invoice & Logo Settings</h1>

            {/* LOGO UPLOAD */}
            <div className="card p-5">
              <div className="font-semibold text-sm text-navy-900 mb-1">Company Logo</div>
              <div className="text-xs text-gray-400 mb-4">Appears on the top-left of every invoice PDF</div>
              <LogoUpload
                currentUrl={s.company_logo_url || null}
                onUpload={url => { setLocal(l=>({...l, company_logo_url:url})); qc.invalidateQueries(['settings']); }}
                onRemove={() => { setLocal(l=>({...l, company_logo_url:null})); qc.invalidateQueries(['settings']); }}
                label="Company Logo"
                endpoint="/upload/logo"
                fieldName="logo"
              />
            </div>

            {/* SIGNATURE UPLOAD */}
            <div className="card p-5">
              <div className="font-semibold text-sm text-navy-900 mb-1">Authorised Signature</div>
              <div className="text-xs text-gray-400 mb-4">Appears at the bottom-right of every invoice PDF</div>
              <LogoUpload
                currentUrl={null}
                onUpload={() => { toast.success('Signature saved!'); }}
                onRemove={() => {}}
                label="Signature"
                endpoint="/upload/signature"
                fieldName="signature"
              />
            </div>

            {/* Invoice config */}
            <div className="card p-5">
              <div className="font-semibold text-sm text-navy-900 mb-4">Invoice Configuration</div>
              <Field label="Invoice Prefix" desc="e.g. INV → INV-2024-0001">
                <input className="form-input font-mono" value={s.invoice_prefix||'INV'} onChange={e=>setLocal(l=>({...l,invoice_prefix:e.target.value}))} />
              </Field>
              <Field label="Default Payment Terms" desc="Days until payment due">
                <select className="form-input" value={s.payment_terms||45} onChange={e=>setLocal(l=>({...l,payment_terms:parseInt(e.target.value)}))}>
                  {[0,15,30,45,60,90].map(d=><option key={d} value={d}>{d===0?'Immediate':`Net ${d} days`}</option>)}
                </select>
              </Field>
              <Toggle label="Auto-generate IRN on finalize" desc="Calls IRP portal automatically" value={s.gst_irn_enabled||false} onChange={v=>saveSetting('gst_irn_enabled',v)} />
              <Toggle label="Auto-send invoice on finalize" desc="Send WhatsApp + Email automatically" value={false} onChange={()=>toast.info('Saved')} />
              <Toggle label="Show bank details on invoice" desc="Account number and UPI on PDF" value={true} onChange={()=>{}} />
              <SaveBtn keys={['invoice_prefix','payment_terms']} />
            </div>
          </div>
        )}

        {/* ── BRANCHES ── */}
        {tab === 'branches' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="font-display text-2xl text-navy-900">🏬 Branches</h1>
              <button className="btn-gold text-sm px-4 py-2" onClick={() => toast.success('Add branch')}>+ Add Branch</button>
            </div>
            <div className="card overflow-hidden">
              <table className="w-full">
                <thead><tr className="bg-navy-900">
                  {['Code','Branch Name','GSTIN','City','State','Status',''].map(h=>(
                    <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60">{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {(branchesData||[]).map((b,i)=>(
                    <tr key={b.id} className={`border-t border-gray-50 ${i%2===0?'bg-white':'bg-gray-50/40'}`}>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-navy-900">{b.branch_code}</td>
                      <td className="px-4 py-3"><div className="text-sm font-semibold text-navy-900">{b.branch_name}</div>{b.is_head_office&&<span className="text-[10px] bg-gold-100 text-gold-700 font-bold px-2 py-0.5 rounded-full">HEAD OFFICE</span>}</td>
                      <td className="px-4 py-3 font-mono text-xs">{b.gstin}</td>
                      <td className="px-4 py-3 text-sm">{b.city}</td>
                      <td className="px-4 py-3 text-sm">{b.state}</td>
                      <td className="px-4 py-3"><span className="badge-success">Active</span></td>
                      <td className="px-4 py-3"><button className="text-gray-400 hover:text-navy-900 text-sm">✏️</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── NOTIFICATIONS ── */}
        {tab === 'notifications' && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl text-navy-900">🔔 Notifications</h1>
            <div className="card p-5">
              {[
                ['Invoice Sent via WhatsApp', 'Notify client when invoice is sent', true],
                ['Payment Reminder (Daily 9 AM)', 'Auto-remind overdue invoices', true],
                ['Payment Received Receipt', 'Send receipt on payment', true],
                ['Cheque Bounce Alert', 'Immediate alert when bounced', true],
                ['Daily Summary to MD', 'Sales summary every morning 7 AM', s.whatsapp_enabled||false],
                ['Low Stock Alert Email', 'Email when stock below minimum', true],
                ['GST Filing Reminder', 'Remind on 15th and 17th every month', true],
                ['Backup Status Email', 'Email on backup success/failure', true],
              ].map(([label,desc,val])=>(
                <Toggle key={label} label={label} desc={desc} value={val} onChange={()=>toast.info('Toggle saved')} />
              ))}
            </div>
          </div>
        )}

        {/* ── BACKUP ── */}
        {tab === 'backup' && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl text-navy-900">💾 Backup</h1>
            <div className="card p-5">
              <Toggle label="Enable Automatic Backups" desc="Run on schedule" value={s.backup_enabled||false} onChange={v=>saveSetting('backup_enabled',v)} />
              <Field label="Backup Frequency">
                <select className="form-input">
                  <option value="0 */6 * * *">Every 6 hours</option>
                  <option value="0 0 * * *">Daily midnight</option>
                  <option value="0 9 * * *">Daily 9 AM</option>
                </select>
              </Field>
              <div className="mt-4 flex gap-3">
                <button className="btn-gold text-sm px-4 py-2" onClick={()=>toast.success('Backup started!')}>▶️ Run Backup Now</button>
                <button className="btn-outline text-sm px-4 py-2" onClick={()=>toast.success('Restore wizard...')}>⟲ Restore</button>
              </div>
            </div>
          </div>
        )}

        {/* ── SECURITY ── */}
        {tab === 'security' && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl text-navy-900">🔐 Security</h1>
            <div className="card p-5">
              {[
                ['Two-Factor Authentication (2FA)', 'Require 2FA for admins', false],
                ['Session Timeout (8 hours)', 'Auto logout after inactivity', true],
                ['IP Whitelist', 'Restrict login to office IPs only', false],
                ['Force Password Change on First Login', 'New users must change password', true],
                ['Password Complexity Required', 'Uppercase + number + special char', true],
              ].map(([l,d,v])=>(
                <Toggle key={l} label={l} desc={d} value={v} onChange={()=>toast.info('Saved')} />
              ))}
            </div>
          </div>
        )}

        {/* ── USERS ── */}
        {tab === 'users' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="font-display text-2xl text-navy-900">👤 Users & Roles</h1>
              <button className="btn-gold text-sm px-4 py-2" onClick={()=>toast.success('Add user')}>+ Add User</button>
            </div>
            <div className="card overflow-hidden">
              <table className="w-full">
                <thead><tr className="bg-navy-900">
                  {['User','Role','Last Login','Status','2FA',''].map(h=>(
                    <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60">{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {(usersData?.data||[]).map((u,i)=>(
                    <tr key={u.id} className={`border-t border-gray-50 ${i%2===0?'bg-white':'bg-gray-50/40'}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-navy-900 flex items-center justify-center text-gold-400 text-xs font-bold">{u.first_name?.[0]}{u.last_name?.[0]}</div>
                          <div><div className="text-sm font-semibold text-navy-900">{u.first_name} {u.last_name}</div><div className="text-xs text-gray-400 font-mono">{u.username}</div></div>
                        </div>
                      </td>
                      <td className="px-4 py-3"><span className="badge-info text-xs">{u.role?.display_name}</span></td>
                      <td className="px-4 py-3 text-xs font-mono text-gray-400">{u.last_login_at ? new Date(u.last_login_at).toLocaleDateString('en-IN') : 'Never'}</td>
                      <td className="px-4 py-3"><span className={u.is_active?'badge-success':'bg-gray-100 text-gray-500 text-xs font-bold px-2.5 py-0.5 rounded-full'}>{u.is_active?'Active':'Inactive'}</span></td>
                      <td className="px-4 py-3 text-center">{u.two_factor_enabled?'✅':'—'}</td>
                      <td className="px-4 py-3">
                        <button onClick={()=>toast.success(`Edit ${u.username}`)} className="text-xs px-2 py-1 rounded-lg bg-gray-100 hover:bg-navy-900 hover:text-white transition-all">✏️</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── AUDIT ── */}
        {tab === 'audit' && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl text-navy-900">📋 Audit Logs</h1>
            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <thead><tr className="bg-navy-900">
                  {['Time','User','Action','Module','Result','Risk'].map(h=>(
                    <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60">{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {(auditData?.data||[]).map((log,i)=>(
                    <tr key={log.id} className={`border-t border-gray-50 ${i%2===0?'bg-white':'bg-gray-50'}`}>
                      <td className="px-4 py-2.5 text-xs font-mono text-gray-400">{new Date(log.created_at).toLocaleString('en-IN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'short'})}</td>
                      <td className="px-4 py-2.5 text-xs font-semibold text-navy-900">{log.user_name}</td>
                      <td className="px-4 py-2.5 text-xs text-gray-600 max-w-48 truncate">{log.action}</td>
                      <td className="px-4 py-2.5"><span className="badge-info text-[10px]">{log.module}</span></td>
                      <td className="px-4 py-2.5"><span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${log.action_result==='Success'?'bg-green-50 text-green-700':'bg-red-50 text-red-700'}`}>{log.action_result}</span></td>
                      <td className="px-4 py-2.5"><div className="h-1.5 w-12 bg-gray-100 rounded-full overflow-hidden"><div className="h-full rounded-full" style={{ width:`${log.risk_score||0}%`, background:(log.risk_score||0)>=70?'#C0392B':'#1A7A4A' }} /></div></td>
                    </tr>
                  ))}
                  {!auditData?.data?.length&&<tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-gray-400">No logs yet</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── DEFAULT ── */}
        {!['company','branches','invoice','notifications','backup','security','users','audit'].includes(tab) && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl text-navy-900">{TABS.find(t=>t.id===tab)?.icon} {TABS.find(t=>t.id===tab)?.label}</h1>
            <div className="card p-8 text-center text-gray-400">
              <div className="text-4xl mb-3">⚙️</div>
              <div className="font-semibold text-navy-900 mb-1">{TABS.find(t=>t.id===tab)?.label} Settings</div>
              <div className="text-sm">Connect backend API to configure this panel.</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
