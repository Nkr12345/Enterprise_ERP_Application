import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function UserManagement() {
  const [showForm, setShowForm] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [form, setForm]         = useState({ first_name:'', last_name:'', username:'', email:'', mobile:'', role_id:'', password:'', branch_ids:[1] });
  const qc = useQueryClient();

  const { data: usersData, isLoading } = useQuery({
    queryKey: ['users-full'],
    queryFn:  () => api.get('/users', { params: { per_page: 50 } }).then(r => r.data),
  });
  const { data: rolesData } = useQuery({
    queryKey: ['roles'],
    queryFn:  () => api.get('/users/roles').then(r => r.data.data.roles),
  });
  const { data: statsData } = useQuery({
    queryKey: ['user-stats'],
    queryFn:  () => api.get('/users/stats').then(r => r.data.data),
  });

  const createMutation = useMutation({
    mutationFn: (data) => api.post('/users', data),
    onSuccess:  () => { toast.success('User created!'); qc.invalidateQueries(['users-full']); setShowForm(false); },
    onError:    (e) => toast.error(e.response?.data?.error?.message || 'Failed to create user'),
  });

  const toggleMutation = useMutation({
    mutationFn: (id) => api.put(`/users/${id}/toggle-active`),
    onSuccess:  () => { toast.success('User status updated'); qc.invalidateQueries(['users-full']); },
  });

  const resetPwdMutation = useMutation({
    mutationFn: (id) => api.put(`/users/${id}/reset-password`, { new_password: 'ChangeMe@123' }),
    onSuccess:  () => toast.success('Password reset to ChangeMe@123'),
  });

  const handleSubmit = () => {
    if (!form.first_name || !form.username || !form.email || !form.role_id) {
      toast.error('Please fill all required fields'); return;
    }
    createMutation.mutate(form);
  };

  const users  = usersData?.data || [];
  const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN') : 'Never';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-navy-900">User Management</h1>
          <p className="text-sm text-gray-400 mt-0.5">Manage user accounts, roles and access</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditUser(null); setForm({ first_name:'', last_name:'', username:'', email:'', mobile:'', role_id:'', password:'ChangeMe@123', branch_ids:[1] }); }}
                className="btn-gold text-sm px-4 py-2">+ Add User</button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Total Users',    val: statsData?.total    || users.length, color: '#0F1F3D' },
          { label: 'Active',         val: statsData?.active   || users.filter(u=>u.is_active).length, color: '#1A7A4A' },
          { label: 'Inactive',       val: statsData?.inactive || users.filter(u=>!u.is_active).length, color: '#9A9A8A' },
          { label: 'Locked',         val: statsData?.locked   || 0, color: '#C0392B' },
        ].map(({ label, val, color }) => (
          <div key={label} className="card p-4 text-center" style={{ borderTopWidth:2, borderTopStyle:'solid', borderTopColor: color }}>
            <div className="font-display text-2xl text-navy-900">{val}</div>
            <div className="text-xs text-gray-400">{label}</div>
          </div>
        ))}
      </div>

      {/* User Table */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-400 text-sm">Loading users...</div>
        ) : (
          <table className="w-full">
            <thead><tr className="bg-navy-900">
              {['User','Role Level','Email / Mobile','Branches','Last Login','Status','2FA','Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60">{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {users.map((u, i) => (
                <tr key={u.id} className={`border-t border-gray-50 hover:bg-gold-50/30 ${i%2===0?'bg-white':'bg-gray-50/40'}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-navy-900 flex items-center justify-center text-gold-400 text-sm font-bold flex-shrink-0">
                        {u.first_name?.[0]}{u.last_name?.[0]}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-navy-900">{u.first_name} {u.last_name}</div>
                        <div className="text-xs text-gray-400 font-mono">@{u.username}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-xs font-semibold text-navy-900">{u.role?.display_name}</div>
                    <div className="text-[10px] text-gray-400">Level {u.role?.level}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-xs text-gray-600">{u.email}</div>
                    <div className="text-xs text-gray-400 font-mono">{u.mobile || '—'}</div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-mono">{(u.branch_ids||[]).length}</span>
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-gray-400">{fmtDate(u.last_login_at)}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => toggleMutation.mutate(u.id)}
                            className={`text-xs font-bold px-2.5 py-1 rounded-full cursor-pointer transition-all ${u.is_active ? 'bg-green-50 text-green-700 hover:bg-red-50 hover:text-red-700' : 'bg-gray-100 text-gray-500 hover:bg-green-50 hover:text-green-700'}`}>
                      {u.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-center text-base">{u.two_factor_enabled ? '✅' : '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <button onClick={() => { setEditUser(u); setShowForm(true); }} title="Edit"
                              className="w-7 h-7 rounded-lg bg-gray-100 hover:bg-navy-900 hover:text-white transition-all text-xs flex items-center justify-center">✏️</button>
                      <button onClick={() => resetPwdMutation.mutate(u.id)} title="Reset Password"
                              className="w-7 h-7 rounded-lg bg-gray-100 hover:bg-orange-500 hover:text-white transition-all text-xs flex items-center justify-center">🔑</button>
                      <button onClick={() => toast.success(`Login as ${u.username}...`)} title="Impersonate"
                              className="w-7 h-7 rounded-lg bg-gray-100 hover:bg-blue-600 hover:text-white transition-all text-xs flex items-center justify-center">👤</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit User Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center" onClick={e => e.target===e.currentTarget && setShowForm(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-[520px] overflow-hidden">
            <div className="bg-navy-900 px-6 py-5 flex items-center justify-between">
              <div className="font-display text-lg text-white">{editUser ? 'Edit User' : 'Add New User'}</div>
              <button onClick={() => setShowForm(false)} className="text-white/50 hover:text-white w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {[['First Name','first_name'],['Last Name','last_name']].map(([label, key]) => (
                  <div key={key}>
                    <label className="form-label">{label} *</label>
                    <input className="form-input" value={form[key]} onChange={e => setForm(f => ({...f,[key]:e.target.value}))} placeholder={label} />
                  </div>
                ))}
                {[['Username','username','text'],['Email','email','email'],['Mobile','mobile','tel'],['Password','password','password']].map(([label, key, type]) => (
                  <div key={key}>
                    <label className="form-label">{label} {key!=='mobile'?'*':''}</label>
                    <input type={type} className="form-input" value={form[key]} onChange={e => setForm(f => ({...f,[key]:e.target.value}))} placeholder={label} />
                  </div>
                ))}
                <div className="col-span-2">
                  <label className="form-label">Role *</label>
                  <select className="form-input" value={form.role_id} onChange={e => setForm(f => ({...f, role_id: e.target.value}))}>
                    <option value="">— Select Role —</option>
                    {(rolesData || []).map(r => <option key={r.id} value={r.id}>{r.display_name} (Level {r.level})</option>)}
                  </select>
                </div>
              </div>
              <div className="bg-blue-50 rounded-xl p-3 text-xs text-blue-700">
                💡 Default password is <strong>ChangeMe@123</strong>. User must change on first login.
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={handleSubmit} disabled={createMutation.isPending}
                        className="btn-gold flex-1 justify-center py-2.5">
                  {createMutation.isPending ? '⏳ Creating...' : editUser ? '💾 Update User' : '+ Create User'}
                </button>
                <button onClick={() => setShowForm(false)} className="btn-outline px-6 py-2.5">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
