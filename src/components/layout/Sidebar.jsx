import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

const NAV = [
  { section:'Main',      items:[{ to:'/dashboard', icon:'📊', label:'Dashboard' }] },
  { section:'Sales',     items:[
    { to:'/invoices',  icon:'🧾', label:'Invoices'     },
    { to:'/clients',   icon:'👥', label:'Clients'      },
    { to:'/sellers',   icon:'🏆', label:'Sellers'      },
  ]},
  { section:'Purchase',  items:[
    { to:'/purchase',  icon:'📦', label:'Purchase Orders' },
    { to:'/vendors',   icon:'🏭', label:'Vendors'         },
  ]},
  { section:'Inventory', items:[
    { to:'/inventory', icon:'🏪', label:'Stock Dashboard' },
  ]},
  { section:'Finance',   items:[
    { to:'/payments',  icon:'💳', label:'Payments'        },
    { to:'/gst',       icon:'🏛️', label:'GST & E-Invoice' },
    { to:'/reports',   icon:'📑', label:'Reports'         },
  ]},
  { section:'Admin',     items:[
    { to:'/users',           icon:'👤', label:'Users & Roles' },
    { to:'/settings',        icon:'⚙️', label:'Settings'      },
    { to:'/settings/audit',  icon:'📋', label:'Audit Logs'    },
    { to:'/settings/backup', icon:'💾', label:'Backup'        },
  ]},
];

export default function Sidebar({ open }) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  if (!open) return null;

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-[260px] bg-navy-900 flex flex-col z-50">
      <div className="px-5 py-4 border-b border-white/5 flex items-center gap-3 flex-shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-gold-500 to-gold-400 flex items-center justify-center font-display text-lg font-bold text-navy-950 flex-shrink-0">E</div>
        <div>
          <div className="text-white font-semibold text-sm leading-tight">EnterpriseERP</div>
          <div className="text-gold-500/70 text-[10px] font-mono">VKC Plastomers</div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto py-2">
        {NAV.map(({ section, items }) => (
          <div key={section} className="mb-1">
            <div className="text-white/20 text-[9px] font-bold uppercase tracking-[2.5px] px-5 py-1.5">{section}</div>
            {items.map(({ to, icon, label }) => (
              <NavLink key={to} to={to}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-5 py-2 text-sm transition-all ${isActive
                    ? 'bg-gold-500/10 text-gold-400 border-r-2 border-gold-400 font-semibold'
                    : 'text-white/50 hover:bg-white/5 hover:text-white/80'}`
                }>
                <span className="text-base w-5 text-center flex-shrink-0">{icon}</span>
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="p-3 border-t border-white/5 flex-shrink-0">
        <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/4 hover:bg-white/8 transition-colors">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gold-500 to-gold-400 flex items-center justify-center text-navy-950 font-bold text-xs flex-shrink-0">
            {user?.first_name?.[0]}{user?.last_name?.[0]}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white text-xs font-semibold truncate">{user?.first_name} {user?.last_name}</div>
            <div className="text-gold-500/70 text-[10px] truncate">{user?.role?.display_name}</div>
          </div>
          <button onClick={async () => { await logout(); navigate('/login'); }} title="Logout" className="text-white/25 hover:text-red-400 transition-colors p-1 flex-shrink-0">⏏</button>
        </div>
      </div>
    </aside>
  );
}
