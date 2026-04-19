import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';

export default function Header({ onMenuClick }) {
  const { user } = useAuthStore();
  const [date] = useState(() => new Date().toLocaleDateString('en-IN', {
    weekday: 'short', day: '2-digit', month: 'short', year: 'numeric'
  }));

  return (
    <header className="h-16 bg-white border-b border-gray-100 flex items-center
                       px-7 gap-4 flex-shrink-0 sticky top-0 z-40">
      <button onClick={onMenuClick}
              className="text-gray-400 hover:text-navy-900 transition-colors text-xl p-1">☰</button>

      <div className="flex-1" />

      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-400 font-mono hidden md:block">{date}</span>

        <button className="w-9 h-9 rounded-xl bg-gray-50 border border-gray-200
                           flex items-center justify-center text-base
                           hover:bg-gold-50 hover:border-gold-500 hover:text-gold-600
                           transition-all duration-150">🔔</button>

        <button className="w-9 h-9 rounded-xl bg-gray-50 border border-gray-200
                           flex items-center justify-center text-base
                           hover:bg-gold-50 hover:border-gold-500 hover:text-gold-600
                           transition-all duration-150">⚙️</button>
      </div>
    </header>
  );
}
