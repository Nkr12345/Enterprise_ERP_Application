// Reusable status badge
const CONFIG = {
  // Invoice statuses
  Draft:       { cls: 'bg-gray-100 text-gray-600',     dot: '#9A9A8A' },
  Sent:        { cls: 'bg-blue-50 text-blue-700',      dot: '#1A4A7A' },
  Finalized:   { cls: 'bg-blue-50 text-blue-800',      dot: '#1A4A7A' },
  Paid:        { cls: 'bg-green-50 text-green-700',    dot: '#1A7A4A' },
  Partial:     { cls: 'bg-yellow-50 text-yellow-700',  dot: '#C8A84B' },
  Overdue:     { cls: 'bg-red-50 text-red-700',        dot: '#C0392B' },
  Cancelled:   { cls: 'bg-gray-100 text-gray-500',     dot: '#9A9A8A' },
  // General
  Active:      { cls: 'bg-green-50 text-green-700',    dot: '#1A7A4A' },
  Inactive:    { cls: 'bg-gray-100 text-gray-500',     dot: '#9A9A8A' },
  Blacklisted: { cls: 'bg-red-50 text-red-700',        dot: '#C0392B' },
  Received:    { cls: 'bg-green-50 text-green-700',    dot: '#1A7A4A' },
  Completed:   { cls: 'bg-green-50 text-green-700',    dot: '#1A7A4A' },
  Bounced:     { cls: 'bg-red-50 text-red-700',        dot: '#C0392B' },
  Generated:   { cls: 'bg-blue-50 text-blue-700',      dot: '#1A4A7A' },
};

export default function StatusBadge({ status, showDot = false }) {
  const cfg = CONFIG[status] || { cls: 'bg-gray-100 text-gray-500', dot: '#9A9A8A' };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${cfg.cls}`}>
      {showDot && <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: cfg.dot }} />}
      {status}
    </span>
  );
}
