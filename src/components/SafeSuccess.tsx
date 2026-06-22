import { Sparkles, Heart, RefreshCw, Home, ShieldCheck } from 'lucide-react';
import { useViewport } from './PhoneViewport';

interface SafeSuccessProps {
  onBackToHome: () => void;
}

export default function SafeSuccess({ onBackToHome }: SafeSuccessProps) {
  const { embedded } = useViewport();
  return (
    <div className={`w-full bg-[#fff8f3] text-on-surface flex justify-center max-w-[430px] mx-auto font-sans relative overflow-hidden ${embedded ? 'h-full' : 'min-h-[100dvh]'}`}>
      <div className="w-full h-full flex flex-col px-6 overflow-hidden">
        
        {/* Decorative ambient elements */}
        <div className="absolute top-16 left-10 text-secondary-container opacity-60 animate-bounce" style={{ animationDuration: '4s' }}>
          <Sparkles className="w-8 h-8" />
        </div>
        <div className="absolute top-36 right-8 text-tertiary-container opacity-60 animate-pulse">
          <Heart className="w-6 h-6 fill-current" />
        </div>
        <div className="absolute bottom-44 left-12 text-primary-container opacity-50">
          <Sparkles className="w-6 h-6 rotate-12" />
        </div>

        {/* Top Header */}
        <header className="flex justify-between items-center w-full h-16 pt-8 pb-2 shrink-0 z-10">
          <div className="w-12 h-12" /> {/* Spacer */}
          <h1 className="font-display text-lg font-bold text-on-surface">报平安成功</h1>
          <div className="w-12 h-12" /> {/* Spacer */}
        </header>

        {/* Main Success Content */}
        <main className="flex-1 flex flex-col items-center justify-center py-8 relative z-10">
          
          {/* Circular smiley success face pulsing */}
          <div className="relative mb-8">
            <div className="w-40 h-40 bg-primary-container rounded-full flex items-center justify-center shadow-[0_8px_32px_rgba(44,167,160,0.25)] animate-pulse">
              <svg viewBox="0 0 100 100" className="w-24 h-24 text-white" fill="none" stroke="currentColor" strokeWidth="6">
                <circle cx="50" cy="50" r="40" strokeWidth="6" />
                <circle cx="35" cy="40" r="5" fill="currentColor" />
                <circle cx="65" cy="40" r="5" fill="currentColor" />
                <path d="M 30,60 A 20,20 0 0,0 70,60" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          {/* Slogan details */}
          <h2 className="font-display text-3xl font-bold text-on-surface mb-3 text-center tracking-tight">已告知家人</h2>
          <p className="text-base text-on-surface-variant text-center mb-10 max-w-[280px] leading-relaxed">
            家人已收到您的平安消息，<br />请放心休息。
          </p>

          {/* Reassurance Card */}
          <div className="w-full bg-white border border-[#ede1d0]/50 rounded-2xl p-5 flex items-center gap-4 shadow-[0_4px_20px_rgba(0,106,101,0.02)] transition-transform hover:scale-[1.02]">
            <div className="w-14 h-14 bg-secondary-container/10 rounded-full flex items-center justify-center shrink-0 text-secondary">
              <svg viewBox="0 0 24 24" className="w-8 h-8" fill="currentColor">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-base font-bold text-on-surface">家人很安心</h3>
              <p className="text-sm text-on-surface-variant mt-0.5">谢谢您的健康打卡，晚辈也很放心！</p>
            </div>
          </div>
        </main>

        {/* Footer Area */}
        <footer className="mt-auto pt-4 pb-10 flex flex-col items-center gap-6 shrink-0 z-10 bg-gradient-to-t from-[#fff8f3] via-[#fff8f3] to-transparent">
          <button 
            onClick={onBackToHome}
            className="w-full h-14 bg-primary text-white font-display text-lg font-bold rounded-full flex items-center justify-center shadow-[0_4px_16px_rgba(0,106,101,0.2)] active:scale-[0.98] hover:bg-opacity-95 transition-all"
          >
            返回首页
          </button>
          
          <div className="flex items-center justify-center gap-1 text-outline opacity-80">
            <ShieldCheck className="w-4.5 h-4.5 text-outline" />
            <span className="text-xs tracking-wider font-semibold">安声 · 温暖陪伴</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
