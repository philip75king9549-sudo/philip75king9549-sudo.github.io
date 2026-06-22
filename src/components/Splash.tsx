import { useEffect, useRef } from 'react';

interface SplashProps {
  onFinish: () => void;
}

export default function Splash({ onFinish }: SplashProps) {
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    const timer = window.setTimeout(() => onFinishRef.current(), 2600);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-[100dvh] w-full bg-[#fff8f3] relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 w-[440px] h-[440px] rounded-full bg-[#f4e9dc]/55 blur-3xl" />
        <div className="absolute left-[30%] top-[34%] w-56 h-56 rounded-full bg-[#b8ded9]/15 blur-3xl" />
      </div>

      <button
        type="button"
        onClick={onFinish}
        id="skip-splash-btn"
        className="absolute top-6 right-6 z-20 px-4 py-2 rounded-full border border-rose-300 bg-white/55 text-xs font-black text-rose-700 backdrop-blur-sm active:scale-95"
      >
        直接进入 →
      </button>

      <div className="absolute top-[43%] left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center gap-5 animate-fade-in-up">
        <div className="w-44 h-44 sm:w-52 sm:h-52 rounded-[36px] bg-white border border-[#f0dcc8] p-2 overflow-hidden shadow-[0_18px_45px_rgba(0,106,101,0.12)]">
          <img
            src="/brand/ansheng-app-icon.png"
            alt="安声"
            className="w-full h-full object-cover rounded-[28px]"
          />
        </div>

        <div className="w-60 h-28 sm:w-72 sm:h-32 flex items-center justify-center">
          <img
            src="/brand/ansheng-wordmark-cropped.png"
            alt="安声"
            className="max-w-full max-h-full object-contain"
          />
        </div>
      </div>

      <div className="absolute left-0 right-0 bottom-10 sm:bottom-12 px-6 text-center animate-fade-in-up">
        <div className="w-12 h-1 rounded-full bg-[#8fc4bf]/50 mx-auto mb-6" />
        <p className="text-lg font-medium text-slate-800 tracking-wide">
          安声 · 不打扰，也能守护
        </p>
        <p className="mt-2 text-xs font-medium text-slate-500 uppercase tracking-[0.16em]">
          Ansheng · Silent Guardian
        </p>
      </div>

      <div className="absolute bottom-0 left-0 w-full h-1 bg-slate-100">
        <div className="h-full bg-[#6eb8b1] rounded-r-full animate-[loading_2.6s_ease-in-out_forwards]" />
      </div>

      <style>{`
        @keyframes loading {
          from { width: 0%; }
          to { width: 100%; }
        }
      `}</style>
    </div>
  );
}
