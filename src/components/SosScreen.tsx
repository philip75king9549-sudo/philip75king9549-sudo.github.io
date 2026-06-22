import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, BellRing, Navigation, HelpCircle, Users, CheckCircle } from 'lucide-react';
import { DbHelper } from '../lib/db';
import { useViewport } from './PhoneViewport';

interface SosScreenProps {
  user: { name: string; uid: string };
  onBack: () => void;
}

export default function SosScreen({ user, onBack }: SosScreenProps) {
  const { embedded } = useViewport();
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0); // 0 to 100
  const [isTriggered, setIsTriggered] = useState(
    () => localStorage.getItem(`ansheng_active_sos_${user.uid}`) === 'true'
  );
  const [showSafetyConfirm, setShowSafetyConfirm] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const progressIntervalRef = useRef<number | null>(null);

  const triggerSOS = async () => {
    if (isTriggered) return;
    setIsTriggered(true);
    localStorage.setItem(`ansheng_active_sos_${user.uid}`, 'true');
    
    // Add warning log to Firestore
    await DbHelper.addStatusLog({
      uid: user.uid,
      date: new Date().toLocaleDateString('zh-CN'),
      time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      type: 'sos',
      emoji: '🚨',
      details: '【触发紧急一键求救（SOS）！】位置已极速共享：北京市朝阳区 · 家中',
      sentTo: 'all',
      senderUid: user.uid,
      senderName: user.name,
      senderRole: 'elder',
      eventCode: 'sos_triggered'
    });
  };

  const confirmSafetyAndExit = async () => {
    if (isResolving) return;
    setIsResolving(true);

    await DbHelper.addStatusLog({
      uid: user.uid,
      date: new Date().toLocaleDateString('zh-CN'),
      time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      type: 'safe',
      emoji: '✅',
      details: '长辈本人已确认当前安全，本次 SOS 紧急求助已解除。',
      sentTo: 'all',
      senderUid: user.uid,
      senderName: user.name,
      senderRole: 'elder',
      eventCode: 'sos_resolved'
    });

    localStorage.setItem(`ansheng_active_sos_${user.uid}`, 'false');
    window.dispatchEvent(new CustomEvent('ansheng-sos-state-change', {
      detail: { uid: user.uid, active: false }
    }));
    setShowSafetyConfirm(false);
    setIsTriggered(false);
    setIsResolving(false);
    onBack();
  };

  const startHold = (e: React.FormEvent) => {
    e.preventDefault();
    setHolding(true);
    setProgress(0);

    const requiredTime = 3000; // 3 seconds
    const intervalTime = 50;
    let current = 0;

    progressIntervalRef.current = window.setInterval(() => {
      current += intervalTime;
      const percent = Math.min(100, (current / requiredTime) * 100);
      setProgress(percent);

      if (current >= requiredTime) {
        clearInterval(progressIntervalRef.current!);
        triggerSOS();
      }
    }, intervalTime);
  };

  const cancelHold = () => {
    setHolding(false);
    setProgress(0);
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }
  };

  useEffect(() => {
    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, []);

  // SVG parameters
  const radius = 76;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className={`w-full bg-[#fff8f3] text-on-surface font-sans flex flex-col items-center max-w-[430px] mx-auto relative overflow-hidden ${embedded ? 'h-full' : 'min-h-[100dvh]'}`}>
      
      {/* Top Header */}
      <header className="w-full flex items-center justify-between px-6 h-16 bg-surface shrink-0 border-b border-[#ede1d0]/50 z-40">
        <button 
          onClick={onBack}
          className="w-10 h-10 flex items-center justify-center rounded-full text-on-surface hover:bg-surface-high transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="font-display text-xl font-bold text-on-surface flex-1 text-center pr-10">紧急求助</h1>
      </header>

      <main className="flex-1 w-full flex flex-col items-center px-6 pb-24 overflow-y-auto no-scrollbar">
        
        {/* SOS Pulse Click Area */}
        <div className="w-full flex flex-col items-center mt-6 mb-10">
          <div className="relative w-56 h-56 flex items-center justify-center mb-6 select-none">
            {/* Pulsing ring graphic animation */}
            <div className={`absolute inset-0 rounded-full bg-red-500/20 ${holding ? 'pulse-ring-active duration-75' : 'pulse-ring-active'}`} />
            <div className="absolute inset-4 rounded-full bg-red-500/30 pulse-ring-active" style={{ animationDelay: '-1s' }} />

            {/* Circular press buttons with dashed indicators */}
            <button 
              onMouseDown={startHold}
              onMouseUp={cancelHold}
              onMouseLeave={cancelHold}
              onTouchStart={startHold}
              onTouchEnd={cancelHold}
              className={`relative z-10 w-44 h-44 rounded-full bg-[#FF5B4D] shadow-[0_8px_32px_rgba(255,91,77,0.35)] flex flex-col items-center justify-center active:scale-95 transition-all overflow-hidden border-2 border-white/20 select-none group cursor-pointer`}
            >
              <svg className="absolute inset-0 w-full h-full pointer-events-none rotate-[-90deg]">
                <circle cx="88" cy="88" r="76" fill="transparent" stroke="rgba(250,250,250,0.15)" strokeWidth="8"/>
                <circle 
                  cx="88" 
                  cy="88" 
                  r="76" 
                  fill="transparent" 
                  stroke="#ffffff" 
                  strokeWidth="8"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-100 ease-linear"
                />
              </svg>
              <BellRing className="w-16 h-16 text-white mb-1.5 animate-pulse" />
              <span className="text-white text-lg font-bold font-display">长按求助</span>
              <span className="text-white/80 text-xs mt-0.5 font-bold">持续三秒</span>
            </button>
          </div>
          
          <h2 className="text-xl font-bold font-display text-on-surface text-center mb-1">
            遇到紧急情况？
          </h2>
          <p className="text-sm text-on-surface-variant text-center">
            长按上方图标直接发起最高优先级告急警报
          </p>
        </div>

        {/* Informative Instructions Cards */}
        <div className="w-full flex flex-col gap-3">
          <div className="bg-white border border-[#ede1d0]/50 rounded-2xl p-5 flex items-start gap-4 shadow-[0_4px_24px_rgba(0,0,106,0.01)]">
            <div className="w-10 h-10 rounded-full bg-primary/5 text-primary flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" />
              </svg>
            </div>
            <div>
              <h3 className="text-base font-bold text-on-surface mb-1">定位与一键呼机说明</h3>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                按压将自动抓取长辈位置并接通呼叫线，无需多部翻找联系目录，简单最快。
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#ede1d0]/50 rounded-2xl p-5 flex items-start gap-4 shadow-[0_4px_24px_rgba(0,0,106,0.01)]">
            <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
              <BellRing className="w-5 h-5 text-[#ba1a1a]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-on-surface mb-1">直系子女全端大音量轰鸣</h3>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                发起后，所有绑定晚辈手机即便处于静音震动，亦将触发安声强制大音量语音报警，确保100%收到求救！
              </p>
            </div>
          </div>

          {/* Location markers */}
          <div className="bg-white border border-[#ede1d0]/50 rounded-2xl p-4 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <Navigation className="w-5 h-5 text-primary fill-current shrink-0 animate-bounce" />
              <span className="text-sm font-bold text-on-surface">防丢GPS高精定位中</span>
            </div>
            <div className="flex items-center gap-1 text-[#006a65]">
              <span className="w-2 h-2 rounded-full bg-[#2ca7a0]" />
              <span className="text-xs font-bold text-on-surface-variant">3位子女待命</span>
            </div>
          </div>
        </div>

        {/* Buttons Action */}
        <div className="w-full mt-8 flex flex-col gap-3">
          <button 
            onClick={triggerSOS}
            className="w-full h-16 bg-[#ff6254] text-white rounded-2xl font-bold font-display text-lg shadow-[0_4px_24px_rgba(255,98,84,0.25)] active:bg-[#e04c3d] transition-colors cursor-pointer"
          >
            发起紧急求助
          </button>
          
          <button 
            onClick={onBack}
            className="w-full h-14 bg-transparent text-on-surface-variant rounded-2xl text-base font-bold border-2 border-outline-variant active:bg-[#ede1d0]/30 transition-colors"
          >
            误触取消
          </button>
        </div>
      </main>

      {/* Majestic Immersive SOS Triggered Overlay */}
      {isTriggered && (
        <div className="fixed inset-0 z-50 bg-[#ba1a1a] text-white flex flex-col items-center justify-center p-8 animate-fade-in text-center max-w-[430px] mx-auto select-none">
          <div className="absolute inset-0 bg-red-950/20 pointer-events-none custom-pulse-fast opacity-60" />
          
          <div className="relative mb-8 z-10 w-44 h-44 bg-white/10 rounded-full flex items-center justify-center border-4 border-white animate-pulse">
            <svg viewBox="0 0 24 24" className="w-24 h-24 text-white animate-bounce" fill="currentColor">
              <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z" />
            </svg>
          </div>

          <h2 className="font-display text-4xl font-extrabold text-white mb-4 tracking-tight z-10 drop-shadow-md">
            紧急求助已通知家人！
          </h2>
          
          <p className="text-xl text-red-100 font-bold max-w-[320px] leading-relaxed mb-6 z-10">
            我们已向所有绑定家人拨发紧急呼叫，并发送高精GPS定位！
          </p>

          <p className="text-base text-red-200 font-medium z-10 animate-pulse bg-black/15 px-4 py-2 rounded-full mb-6">
            长辈请放下手机，在原地安心等待...
          </p>

          <button
            type="button"
            onClick={() => setShowSafetyConfirm(true)}
            className="relative z-10 w-full h-16 rounded-2xl bg-white text-[#9f1717] text-lg font-black shadow-2xl active:scale-95 flex items-center justify-center gap-2"
          >
            <CheckCircle className="w-6 h-6" />
            我现在安全，解除求助
          </button>
          <p className="relative z-10 text-xs text-red-100/80 font-bold mt-3">
            只有您本人确认安全后，此页面才会退出
          </p>

          {showSafetyConfirm && (
            <div className="absolute inset-0 z-30 bg-black/55 backdrop-blur-sm p-6 flex items-center justify-center">
              <div className="w-full bg-white text-gray-900 rounded-[32px] p-6 shadow-2xl">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle className="w-9 h-9" />
                </div>
                <h3 className="text-2xl font-black text-center mt-4">请确认您现在安全</h3>
                <p className="text-base font-bold text-gray-600 text-center leading-relaxed mt-3">
                  确认后将解除本次紧急求助，子女端会立即停止报警并收到您的安全消息。
                </p>
                <div className="space-y-3 mt-6">
                  <button
                    type="button"
                    disabled={isResolving}
                    onClick={() => void confirmSafetyAndExit()}
                    className="w-full h-14 rounded-2xl bg-emerald-600 text-white text-lg font-black active:scale-95 disabled:opacity-60"
                  >
                    {isResolving ? '正在通知家人…' : '我已安全，确认解除'}
                  </button>
                  <button
                    type="button"
                    disabled={isResolving}
                    onClick={() => setShowSafetyConfirm(false)}
                    className="w-full h-13 rounded-2xl bg-red-50 text-red-700 text-base font-black border border-red-100 active:scale-95"
                  >
                    我仍需要帮助
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
