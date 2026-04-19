// Reusable modal component
export default function Modal({ open, onClose, title, subtitle, children, width = '520px', footer }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center"
         onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl overflow-hidden" style={{ width, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
        <div className="bg-navy-900 px-6 py-5 flex items-start justify-between flex-shrink-0">
          <div>
            <div className="font-display text-lg text-white">{title}</div>
            {subtitle && <div className="text-xs text-white/50 mt-0.5">{subtitle}</div>}
          </div>
          <button onClick={onClose} className="text-white/50 hover:text-white w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">✕</button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
        {footer && <div className="px-6 py-4 border-t border-gray-100 flex-shrink-0">{footer}</div>}
      </div>
    </div>
  );
}
