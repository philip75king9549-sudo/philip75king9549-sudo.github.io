import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Mic, Share2 } from 'lucide-react';
import { DbHelper } from '../lib/db';
import { useViewport } from './PhoneViewport';
import { FamilyMember, StatusLog } from '../types';

interface SayPhraseProps {
  user: { name: string; uid: string };
  onBack: () => void;
  onNavigate: (page: string) => void;
  onRequestAssistance: () => void;
  receivedMessages?: StatusLog[];
}

export default function SayPhrase({
  user,
  onBack,
  onNavigate,
  onRequestAssistance,
  receivedMessages = []
}: SayPhraseProps) {
  const { embedded } = useViewport();
  const [selectedTarget, setSelectedTarget] = useState<string>('all');
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [recording, setRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const recordingStartedAtRef = useRef<number | null>(null);
  const recordingTimerRef = useRef<number | null>(null);

  const quickMessages = [
    '我想你们了',
    '今天挺好的',
    '记得吃饭',
    '多休息'
  ];

  const showSuccess = (message: string) => {
    setSuccessMessage(message);
    window.setTimeout(() => {
      setSuccessMessage(null);
      onBack();
    }, 2200);
  };

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    DbHelper.getFamilyMembers(user.uid, (data) => {
      setMembers(data);
      setSelectedTarget((current) =>
        current === 'all' || data.some((member) => member.id === current)
          ? current
          : 'all'
      );
    }).then((cleanup) => {
      unsubscribe = cleanup;
    });
    return () => unsubscribe?.();
  }, [user.uid]);

  const handleSendQuickMessage = async (msg: string) => {
    const targetPayload = selectedTarget === 'all' ? '所有人' : members.find(t => t.id === selectedTarget)?.name || '家人';
    
    await DbHelper.addStatusLog({
      uid: user.uid,
      date: new Date().toLocaleDateString('zh-CN'),
      time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      type: 'voice',
      emoji: '💬',
      details: `留下一句快捷问候：“${msg}”。发送给：${targetPayload}`,
      sentTo: selectedTarget === 'all' ? 'all' : [targetPayload],
      senderUid: user.uid,
      senderName: user.name,
      senderRole: 'elder',
      messageText: msg,
      messageKind: 'text'
    });

    showSuccess(`已把“${msg}”发送给${targetPayload}`);
  };

  const finishVoiceRecord = async () => {
    if (recordingStartedAtRef.current === null) return;

    const duration = Math.max(
      1,
      Math.min(60, Math.round((Date.now() - recordingStartedAtRef.current) / 1000))
    );
    recordingStartedAtRef.current = null;
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    setRecording(false);
    setRecordingSeconds(0);

    const targetPayload = selectedTarget === 'all'
      ? '所有人'
      : members.find(t => t.id === selectedTarget)?.name || '家人';

    await DbHelper.addStatusLog({
      uid: user.uid,
      date: new Date().toLocaleDateString('zh-CN'),
      time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      type: 'voice',
      emoji: '🎙',
      details: `发送了一条${duration}秒的语音消息。`,
      sentTo: selectedTarget === 'all' ? 'all' : [targetPayload],
      senderUid: user.uid,
      senderName: user.name,
      senderRole: 'elder',
      messageText: `${duration}秒语音消息`,
      messageKind: 'voice'
    });

    showSuccess(`语音留言已发送给${targetPayload}`);
  };

  const startVoiceRecord = () => {
    if (recordingStartedAtRef.current !== null) return;
    recordingStartedAtRef.current = Date.now();
    setRecordingSeconds(0);
    setRecording(true);
    recordingTimerRef.current = window.setInterval(() => {
      if (recordingStartedAtRef.current === null) return;
      const seconds = Math.min(
        60,
        Math.floor((Date.now() - recordingStartedAtRef.current) / 1000)
      );
      setRecordingSeconds(seconds);
      if (seconds >= 60) {
        void finishVoiceRecord();
      }
    }, 250);
  };

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current !== null) {
        window.clearInterval(recordingTimerRef.current);
      }
    };
  }, []);

  const formatTimer = (seconds: number) => `00:${String(seconds).padStart(2, '0')}`;

  return (
    <div className={`w-full bg-[#fff8f3] text-on-surface flex flex-col font-sans max-w-[430px] mx-auto window-viewport relative overflow-hidden ${embedded ? 'h-full' : 'min-h-[100dvh]'}`}>
      
      {/* Top Header */}
      <header className="bg-surface-bright flex justify-between items-center w-full px-6 h-16 border-b border-surface-container-high shrink-0 z-40 relative">
        <button 
          onClick={onBack}
          className="w-10 h-10 flex items-center justify-center rounded-full text-on-surface-variant hover:opacity-80 transition-opacity active:scale-95"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="font-display text-lg font-bold text-[#006a65] absolute left-1/2 -translate-x-1/2">
          想说句话
        </h1>
        <div className="w-10" /> {/* Spacer */}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 px-6 py-4 flex flex-col gap-6 overflow-y-auto no-scrollbar pb-32">
        {receivedMessages.length > 0 && (
          <section className="shrink-0 bg-white rounded-3xl border border-emerald-100 shadow-sm p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-black text-[#006a65]">家人给您的留言</h2>
              <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-1 rounded-full">
                {receivedMessages.length} 条
              </span>
            </div>
            <div className="space-y-2">
              {receivedMessages.slice(0, 3).map((message) => (
                <div key={message.id} className="bg-emerald-50/70 rounded-2xl p-3 border border-emerald-100">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-emerald-950">
                      {message.senderName || '家人'}
                    </span>
                    <span className="text-xs text-gray-500">{message.time}</span>
                  </div>
                  <p className="text-base font-bold text-gray-800 mt-1 leading-relaxed">
                    {message.messageText || message.details}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
        
        {/* Voice recording card panel */}
        <section className="shrink-0 flex flex-col items-center justify-center bg-[#f9ecdb] rounded-3xl shadow-[0_4px_24px_rgba(0,106,101,0.02)] border border-[#ede1d0]/50 relative overflow-hidden p-5">
          <div className="text-center mb-4">
            <div className="text-2xl font-bold font-display text-on-surface mb-1">
              {formatTimer(recordingSeconds)} / 01:00
            </div>
            <p className="text-sm text-on-surface-variant font-medium">
              {recording ? '松开手指即可发送' : '按住下面的大按钮开始说话'}
            </p>
          </div>

          <button
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              startVoiceRecord();
            }}
            onPointerUp={(event) => {
              event.currentTarget.releasePointerCapture(event.pointerId);
              void finishVoiceRecord();
            }}
            onPointerCancel={() => void finishVoiceRecord()}
            onContextMenu={(event) => event.preventDefault()}
            className={`w-full min-h-28 rounded-3xl shadow-lg flex items-center justify-center gap-4 text-white transition-all z-20 touch-none select-none cursor-pointer ${
              recording
                ? 'bg-[#b5251f] scale-[0.98] ring-8 ring-red-200'
                : 'bg-[#2ca7a0] active:scale-[0.98]'
            }`}
          >
            <span className={`w-16 h-16 rounded-full flex items-center justify-center ${
              recording ? 'bg-white/25 animate-pulse' : 'bg-white/20'
            }`}>
              <Mic className="w-9 h-9" />
            </span>
            <span className="text-xl font-black tracking-wider">
              {recording ? '正在录音…松开发送' : '按住说话'}
            </span>
          </button>
        </section>

        {/* Recipients choice list */}
        <section className="shrink-0 flex flex-col gap-3">
          <h2 className="text-base font-bold text-on-surface-variant px-1">发送给谁？</h2>
          <div className="flex gap-4 overflow-x-auto pb-2 px-1 no-scrollbar">
            <button 
              onClick={() => setSelectedTarget('all')}
              className="flex flex-col items-center gap-2 flex-shrink-0 active:scale-95 transition-transform"
            >
              <div className={`w-14 h-14 rounded-full flex items-center justify-center shadow border-2 transition-all ${
                selectedTarget === 'all'
                  ? 'bg-primary border-primary text-white ring-4 ring-primary/10'
                  : 'bg-white border-outline-variant/40 text-on-surface-variant'
              }`}>
                <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
                  <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
                </svg>
              </div>
              <span className={`text-xs font-bold ${selectedTarget === 'all' ? 'text-primary' : 'text-on-surface-variant'}`}>
                所有人
              </span>
            </button>
            {members.map(t => (
              <button 
                key={t.id}
                onClick={() => setSelectedTarget(t.id)}
                className="flex flex-col items-center gap-2 flex-shrink-0 active:scale-95 transition-transform"
              >
                <div className={`w-14 h-14 rounded-full flex items-center justify-center shadow border-2 transition-all ${
                  selectedTarget === t.id 
                    ? 'bg-primary border-primary text-white scale-102 ring-4 ring-primary/10' 
                    : 'bg-white border-outline-variant/40 text-on-surface-variant'
                }`}>
                  <img alt={t.name} src={t.avatar} className="w-full h-full object-cover rounded-full" />
                </div>
                <span className={`text-xs font-bold ${selectedTarget === t.id ? 'text-primary' : 'text-on-surface-variant'}`}>
                  {t.name}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Quick Instant Message Blocks */}
        <section className="shrink-0 flex flex-col gap-3">
          <h2 className="text-base font-bold text-on-surface-variant px-1 font-display">
            快捷留言 (点击发送)
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {quickMessages.map((msg, index) => (
              <button 
                key={index}
                onClick={() => handleSendQuickMessage(msg)}
                className="bg-surface-low hover:bg-[#ffeacf] transition-colors rounded-2xl p-4 min-h-[80px] flex items-center justify-center shadow-sm border border-[#ede1d0]/50 active:scale-95"
              >
                <span className="text-base font-bold text-on-surface">{msg}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Screen Assistance Blocks */}
        <section className="shrink-0 bg-secondary-fixed bg-[#ffdcc1] rounded-3xl p-6 shadow-sm flex flex-col gap-4 border border-[#fdb16a]/30">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-bold font-display text-on-secondary-fixed text-[#502c00]">
              需要帮助？
            </h2>
            <p className="text-sm text-on-secondary-fixed-variant text-[#774100] font-sans">
              看不懂手机屏幕？一键呼叫家人跨屏帮您查看！
            </p>
          </div>
          <button 
            onClick={onRequestAssistance}
            className="w-full h-14 bg-secondary hover:brightness-110 transition-all rounded-full flex items-center justify-center gap-2 text-white shadow-md active:scale-95 text-lg font-bold"
          >
            <Share2 className="w-5 h-5 text-white" />
            请求家人协助屏幕
          </button>
        </section>

        <div className="text-center py-4 opacity-50 font-sans text-xs">
          <p className="text-on-surface-variant">安声 · 守护长辈每一刻</p>
        </div>
      </main>

      {successMessage && (
        <div className="absolute inset-0 z-[120] bg-slate-950/35 backdrop-blur-[2px] flex items-center justify-center p-6 animate-fade-in">
          <div className="w-full max-w-sm bg-white rounded-[32px] shadow-2xl border border-emerald-100 p-7 text-center">
            <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-12 h-12" />
            </div>
            <h2 className="text-2xl font-black text-emerald-950 mt-5">留言发送成功</h2>
            <p className="text-base font-bold text-gray-700 leading-relaxed mt-3">
              {successMessage}
            </p>
            <div className="mt-5 bg-emerald-50 text-emerald-800 rounded-2xl px-4 py-3 text-sm font-bold">
              家人会立即收到提醒，请放心
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
