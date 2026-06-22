import { useState, useEffect } from 'react';
import { ArrowLeft, Check, Users, Shield, Clock } from 'lucide-react';
import { FamilyMember } from '../types';
import { DbHelper } from '../lib/db';
import { useViewport } from './PhoneViewport';

interface ReportSafeProps {
  user: { name: string; uid: string };
  onBack: () => void;
  onSuccess: () => void;
  onNavigate: (page: string) => void;
}

export default function ReportSafe({ user, onBack, onSuccess, onNavigate }: ReportSafeProps) {
  const { embedded } = useViewport();
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [selectedTarget, setSelectedTarget] = useState<string>('all'); // 'all' or member id
  const [buttonStatus, setButtonStatus] = useState<'idle' | 'sending' | 'sent'>('idle');

  useEffect(() => {
    let unsub: (() => void) | undefined;
    DbHelper.getFamilyMembers(user.uid, (data) => {
      setMembers(data);
      setSelectedTarget((current) =>
        current === 'all' || data.some((member) => member.id === current)
          ? current
          : 'all'
      );
    }).then((fn) => {
      unsub = fn;
    });
    return () => {
      if (unsub) unsub();
    };
  }, [user.uid]);

  const handleSendSafe = async () => {
    if (buttonStatus !== 'idle') return;
    
    setButtonStatus('sending');
    const targetMember = members.find((member) => member.id === selectedTarget);
    const targetText = selectedTarget === 'all' ? '所有人' : targetMember?.name || '家人';
    
    // Simulate a brief, satisfying, 600ms network transmission delay
    await new Promise((resolve) => setTimeout(resolve, 600));

    await DbHelper.addStatusLog({
      uid: user.uid,
      date: new Date().toLocaleDateString('zh-CN'),
      time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      type: 'safe',
      emoji: '☺',
      details: `我今天过得挺好，平安无事。已告知：${targetText}`,
      sentTo: selectedTarget === 'all' ? 'all' : [selectedTarget],
      senderUid: user.uid,
      senderName: user.name,
      senderRole: 'elder'
    });
    
    setButtonStatus('sent');

    // Show the "已告知" click feedback for 1200ms before navigating to the next screen
    setTimeout(() => {
      onSuccess();
    }, 1200);
  };

  return (
    <div className={`w-full bg-[#fff8f3] text-on-surface flex flex-col items-center max-w-[430px] mx-auto relative overflow-hidden font-sans ${embedded ? 'h-full' : 'min-h-[100dvh]'}`}>
      
      {/* Top Header */}
      <header className="flex justify-between items-center w-full px-6 h-16 bg-surface-bright shrink-0 border-b border-surface-container-high z-40">
        <button 
          aria-label="返回" 
          onClick={onBack}
          className="w-10 h-10 flex items-center justify-center rounded-full active:scale-95 text-[#006a65]"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="font-display text-lg font-bold text-on-surface">报个平安</h1>
        <div className="w-10" /> {/* Balance spacer */}
      </header>

      {/* Main Container */}
      <main className="flex-1 w-full flex flex-col items-center px-6 pt-6 pb-28 overflow-y-auto no-scrollbar">
        <h2 className="font-display text-2xl font-bold text-center mb-8 text-on-surface leading-tight">
          您今天过得怎么样？
        </h2>

        {/* Big Smiley Circle pulsing */}
        <div className="relative flex flex-col items-center justify-center mb-10 w-64 h-64">
          <div className="absolute inset-0 bg-primary-container/10 rounded-full mic-ripple opacity-30" />
          <div className="w-48 h-48 bg-primary-container rounded-full flex items-center justify-center shadow-[0_8px_32px_rgba(44,167,160,0.25)] border-4 border-white active:scale-95 transition-transform duration-200">
            {/* Satisfied Smiley Icon */}
            <svg viewBox="0 0 100 100" className="w-28 h-28 text-white" fill="none" stroke="currentColor" strokeWidth="6">
              <circle cx="50" cy="50" r="40" strokeWidth="6" />
              <circle cx="35" cy="40" r="5" fill="currentColor" />
              <circle cx="65" cy="40" r="5" fill="currentColor" />
              <path d="M 30,60 A 20,20 0 0,0 70,60" strokeLinecap="round" />
            </svg>
          </div>
          <div className="absolute -top-1 right-6 w-12 h-12 bg-tertiary-container rounded-full flex items-center justify-center shadow-md border-2 border-white animate-bounce" style={{ animationDuration: '3s' }}>
            <svg viewBox="0 0 24 24" className="w-6 h-6 text-white" fill="currentColor">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </div>
        </div>

        {/* Send Target Selection Grid */}
        <div className="w-full flex flex-col gap-4 mt-auto">
          <div>
            <h3 className="text-lg font-bold text-on-surface mb-3 pl-1">发送给谁？</h3>
            <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar px-1">
              
              {/* Option: All */}
              <button 
                onClick={() => setSelectedTarget('all')}
                className="flex flex-col items-center gap-1.5 flex-shrink-0 active:scale-95 transition-transform"
              >
                <div className={`w-14 h-14 rounded-full flex items-center justify-center border-2 transition-all shadow-sm ${
                  selectedTarget === 'all' 
                    ? 'border-primary-container bg-primary-container text-white' 
                    : 'border-outline-variant bg-white text-on-surface-variant'
                }`}>
                  <Users className="w-6 h-6" />
                </div>
                <span className={`text-xs font-bold ${selectedTarget === 'all' ? 'text-primary' : 'text-[#3d4948]'}`}>
                  所有人
                </span>
              </button>

              {/* Individual family members options */}
              {members.map(m => (
                <button 
                  key={m.id}
                  onClick={() => setSelectedTarget(m.id)}
                  className="flex flex-col items-center gap-1.5 flex-shrink-0 active:scale-95 transition-transform"
                >
                  <div className={`w-14 h-14 rounded-full overflow-hidden flex items-center justify-center border-2 transition-all shadow-sm ${
                    selectedTarget === m.id 
                      ? 'border-primary-container bg-primary-container ring-2 ring-primary-container/20' 
                      : 'border-outline-variant'
                  }`}>
                    <img alt={m.name} src={m.avatar} className="w-full h-full object-cover" />
                  </div>
                  <span className={`text-xs font-bold ${selectedTarget === m.id ? 'text-primary' : 'text-[#3d4948]'}`}>
                    {m.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="w-full flex flex-col gap-3 mt-4">
            <button 
              onClick={handleSendSafe}
              disabled={buttonStatus !== 'idle'}
              className={`w-full h-14 rounded-2xl font-bold font-display text-lg flex items-center justify-center gap-2 shadow-md transition-all duration-300 ${
                buttonStatus === 'sending'
                  ? 'bg-[#00504c] text-white/80 opacity-90 cursor-not-allowed scale-[0.98]'
                  : buttonStatus === 'sent'
                  ? 'bg-emerald-600 text-white shadow-[0_4px_20px_rgba(16,185,129,0.4)] scale-100'
                  : 'bg-primary text-white shadow-[0_4px_16px_rgba(0,106,101,0.2)] active:scale-[0.98] hover:bg-[#005e59]'
              }`}
            >
              {buttonStatus === 'sending' && (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-6 w-6 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  正在告知中...
                </>
              )}
              {buttonStatus === 'sent' && (
                <>
                  <Check className="w-6 h-6 stroke-[3px] text-white animate-bounce" />
                  已告知家人！
                </>
              )}
              {buttonStatus === 'idle' && '告诉家人我平安'}
            </button>
            <button 
              onClick={() => onNavigate('discomfort-report')}
              disabled={buttonStatus !== 'idle'}
              className="w-full h-14 bg-surface-high/70 hover:bg-surface-high text-on-surface rounded-2xl font-bold text-base flex items-center justify-center active:scale-[0.98] transition-transform disabled:opacity-50 disabled:pointer-events-none"
            >
              我有点不舒服
            </button>
          </div>

          {/* Reassurance text badge */}
          <div className="mt-4 flex items-center justify-center text-on-surface-variant font-medium text-sm gap-2 opacity-90">
            <Shield className="w-5 h-5 text-primary" />
            <span>家人会立即收到您的平安消息</span>
          </div>

          {/* History link button */}
          <button 
            onClick={() => onNavigate('peace-records')}
            className="mt-4 flex items-center justify-center text-primary font-bold text-sm hover:underline decoration-2 underline-offset-4 self-center p-2 rounded-lg hover:bg-[#006a65]/5 transition-colors"
          >
            <Clock className="w-4.5 h-4.5 mr-1" />
            查看平安记录
          </button>
        </div>
      </main>
    </div>
  );
}
