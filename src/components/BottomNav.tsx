import { Home, Users } from 'lucide-react';

interface BottomNavProps {
  activeTab: 'home' | 'contacts' | 'none';
  onNavigate: (step: string) => void;
}

export default function BottomNav({ activeTab, onNavigate }: BottomNavProps) {
  return (
    <nav className="absolute bottom-0 left-0 right-0 rounded-t-3xl bg-white border-t border-outline-variant/40 shadow-[0_-4px_20px_rgba(0,106,101,0.04)] z-50 flex justify-around items-center h-24 max-w-[430px] mx-auto shrink-0 select-none pointer-events-auto">
      <button 
        onClick={() => onNavigate('elder-home')}
        className={`flex flex-col items-center justify-center px-8 py-2.5 transition-all duration-200 cursor-pointer ${
          activeTab === 'home' 
            ? 'bg-primary-container/25 text-[#006a65] rounded-full font-bold' 
            : 'text-on-surface-variant hover:text-[#006a65]'
        }`}
      >
        <Home className="w-7 h-7" />
        <span className="text-sm mt-1">首页</span>
      </button>
      
      <button 
        onClick={() => onNavigate('contacts-list')}
        className={`flex flex-col items-center justify-center px-8 py-2.5 transition-all duration-200 cursor-pointer ${
          activeTab === 'contacts' 
            ? 'bg-[#006a65]/10 text-[#006a65] rounded-full font-bold' 
            : 'text-on-surface-variant hover:text-[#006a65]'
        }`}
      >
        <Users className="w-7 h-7" />
        <span className="text-sm mt-1">联系人</span>
      </button>
    </nav>
  );
}
