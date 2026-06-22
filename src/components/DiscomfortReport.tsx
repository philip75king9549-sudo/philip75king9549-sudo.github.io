import { useState } from 'react';
import { ArrowLeft, Mic, Send, PhoneCall, AlertTriangle, Check, Smile, Settings } from 'lucide-react';
import { DbHelper } from '../lib/db';
import { useViewport } from './PhoneViewport';

interface DiscomfortReportProps {
  user: { name: string; uid: string };
  onBack: () => void;
  onNavigate: (page: string) => void;
}

export default function DiscomfortReport({ user, onBack, onNavigate }: DiscomfortReportProps) {
  const { embedded } = useViewport();
  const [symptom, setSymptom] = useState<string | null>(null);
  const [description, setDescription] = useState<string>('');
  const [recording, setRecording] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'warn' | 'info' } | null>(null);

  const showToast = (text: string, type: 'success' | 'warn' | 'info' = 'success', duration = 1800) => {
    setToastMsg({ text, type });
    setTimeout(() => {
      setToastMsg(null);
    }, duration);
  };

  const handleSendReport = async () => {
    if (!symptom && !description) {
      showToast('⚠️ 请选择症状或填写具体不适说明。', 'warn');
      return;
    }

    const textPayload = symptom 
      ? `身体有些不舒服：[${symptom}]。${description ? ` 详情：${description}` : ''}`
      : `身体有些不舒服。详情：${description}`;

    await DbHelper.addStatusLog({
      uid: user.uid,
      date: new Date().toLocaleDateString('zh-CN'),
      time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      type: 'discomfort',
      emoji: '⚠',
      details: textPayload,
      sentTo: 'all'
    });

    showToast('🚨 身体不适已同步，已告知家人并发送报警提醒！', 'success', 2200);
    setTimeout(() => {
      onBack();
    }, 2200);
  };

  const handleCallFamily = () => {
    showToast('📞 正在呼叫紧急联系人...', 'info', 2000);
    setTimeout(() => {
      window.location.href = 'tel:13800000000';
    }, 1000);
  };

  const handleMicPress = () => {
    setRecording(!recording);
    if (!recording) {
      showToast('🎙️ 正在倾听中，请长辈子说话描述...', 'info', 2000);
      // Simulate real-time audio voice-to-text
      setTimeout(() => {
        setDescription('我刚才有点头晕，现在坐在沙发上休息，不过气有点喘。');
        setRecording(false);
        showToast('✨ 语音识别成功，已整理为文字！', 'success', 2000);
      }, 3000);
    }
  };

  return (
    <div className={`w-full bg-[#fff8f3] text-on-surface flex flex-col font-sans max-w-[430px] mx-auto relative overflow-hidden ${embedded ? 'h-full' : 'min-h-[100dvh]'}`}>
      
      {/* Top Header */}
      <header className="flex justify-between items-center w-full px-6 h-16 bg-surface-bright shrink-0 border-b border-surface-container-high z-40 font-semibold text-gray-500">
        <button 
          onClick={onBack}
          className="w-10 h-10 flex items-center justify-center rounded-full text-on-surface-variant hover:opacity-80 transition-opacity active:scale-95"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <span className="font-display text-lg font-bold text-on-surface">怎么不舒服？</span>
        <button 
          onClick={() => onNavigate('elder-home')}
          className="w-10 h-10 flex items-center justify-center text-primary active:scale-95 transition-transform"
        >
          <Settings className="w-5 h-5" />
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 px-6 py-6 flex flex-col gap-6 overflow-y-auto no-scrollbar pb-12">
        {/* Caption */}
        <div className="text-center mb-2">
          <h2 className="font-display text-3xl font-extrabold text-on-surface mb-2">哪里不舒服？</h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            请选择您的主要症状。长按求助按钮也可立刻通知所有家人和紧急联系人。
          </p>
        </div>

        {/* Symptoms Selection Grid */}
        <div className="grid grid-cols-2 gap-4">
          {/* Card 1: Head pain */}
          <button 
            type="button"
            onClick={() => setSymptom(symptom === '头晕/头痛' ? null : '头晕/头痛')}
            className={`bg-white rounded-2xl p-5 flex flex-col items-center justify-center gap-4 border-2 active:scale-95 transition-all min-h-[140px] relative shadow-sm ${
              symptom === '头晕/头痛' ? 'border-primary' : 'border-transparent'
            }`}
          >
            {symptom === '头晕/头痛' && (
              <div className="absolute top-2 right-2 w-7 h-7 bg-primary text-white rounded-full flex items-center justify-center shadow-md animate-fade-in-up">
                <Check className="w-4 h-4" />
              </div>
            )}
            <div className="w-14 h-14 rounded-full bg-primary-container/10 flex items-center justify-center text-primary">
              <svg viewBox="0 0 24 24" className="w-8 h-8 fill-current">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" />
              </svg>
            </div>
            <span className="text-base font-bold text-on-surface">头晕/头痛</span>
          </button>

          {/* Card 2: Lung pain */}
          <button 
            type="button"
            onClick={() => setSymptom(symptom === '胸闷/气短' ? null : '胸闷/气短')}
            className={`bg-white rounded-2xl p-5 flex flex-col items-center justify-center gap-4 border-2 active:scale-95 transition-all min-h-[140px] relative shadow-sm ${
              symptom === '胸闷/气短' ? 'border-primary' : 'border-transparent'
            }`}
          >
            {symptom === '胸闷/气短' && (
              <div className="absolute top-2 right-2 w-7 h-7 bg-primary text-white rounded-full flex items-center justify-center shadow-md animate-fade-in-up">
                <Check className="w-4 h-4" />
              </div>
            )}
            <div className="w-14 h-14 rounded-full bg-tertiary-container/10 flex items-center justify-center text-tertiary">
              <svg viewBox="0 0 24 24" className="w-8 h-8 fill-current">
                <path d="M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2zm-1 9H9V9h2v2zm0-4H9V5h2v2zm4 4h-2V9h2v2zm0-4h-2V5h2v2z" />
              </svg>
            </div>
            <span className="text-base font-bold text-on-surface">胸闷/气短</span>
          </button>

          {/* Card 3: Legs weakness */}
          <button 
            type="button"
            onClick={() => setSymptom(symptom === '腿脚无力' ? null : '腿脚无力')}
            className={`bg-white rounded-2xl p-5 flex flex-col items-center justify-center gap-4 border-2 active:scale-95 transition-all min-h-[140px] relative shadow-sm ${
              symptom === '腿脚无力' ? 'border-primary' : 'border-transparent'
            }`}
          >
            {symptom === '腿脚无力' && (
              <div className="absolute top-2 right-2 w-7 h-7 bg-primary text-white rounded-full flex items-center justify-center shadow-md animate-fade-in-up">
                <Check className="w-4 h-4" />
              </div>
            )}
            <div className="w-14 h-14 rounded-full bg-[#fdb16a]/15 flex items-center justify-center text-secondary">
              <svg viewBox="0 0 24 24" className="w-8 h-8 fill-current">
                <path d="M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 21h2.1l1.9-8.2L12.5 14v7h2v-8.2l-1.9-1.9.6-3.1c1 1.2 2.5 1.9 4.3 1.9V7.7c-1.5 0-2.7-.8-3.5-2L13 4.3c-.4-.7-1.1-1.1-2-1.1-.5 0-1 .2-1.4.5L5 6.4V11h2V7.4l2.8-1.5" />
              </svg>
            </div>
            <span className="text-base font-bold text-on-surface">腿脚无力</span>
          </button>

          {/* Card 4: Other */}
          <button 
            type="button"
            onClick={() => setSymptom(symptom === '其他情况' ? null : '其他情况')}
            className={`bg-white rounded-2xl p-5 flex flex-col items-center justify-center gap-4 border-2 active:scale-95 transition-all min-h-[140px] relative shadow-sm ${
              symptom === '其他情况' ? 'border-primary' : 'border-transparent'
            }`}
          >
            {symptom === '其他情况' && (
              <div className="absolute top-2 right-2 w-7 h-7 bg-primary text-white rounded-full flex items-center justify-center shadow-md animate-fade-in-up">
                <Check className="w-4 h-4" />
              </div>
            )}
            <div className="w-14 h-14 rounded-full bg-outline-variant/30 flex items-center justify-center text-on-surface-variant">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <span className="text-base font-bold text-on-surface">其他情况</span>
          </button>
        </div>

        {/* Text descriptions */}
        <div className="flex flex-col gap-4 mt-2">
          <textarea 
            className="w-full p-4 rounded-2xl border-2 border-outline-variant/60 bg-white text-base text-on-surface focus:border-primary outline-none min-h-[100px] transition-colors resize-none shadow-inner"
            placeholder="请简要描述您的具体不舒服细节..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          
          <button 
            type="button"
            onClick={handleMicPress}
            className={`w-full h-14 border-2 rounded-2xl flex items-center justify-center gap-3 text-lg font-bold active:scale-95 transition-all ${
              recording 
                ? 'bg-primary-container text-white border-primary-container animate-pulse shadow-md' 
                : 'bg-primary-container/10 text-primary border-primary hover:bg-primary-container/15'
            }`}
          >
            <Mic className="w-5 h-5 text-current" />
            {recording ? '正在连录三秒并识别，请说话...' : '按住说话描述'}
          </button>
        </div>

        {/* Foot Action Buttons */}
        <div className="mt-6 flex flex-col gap-4">
          <button 
            onClick={handleSendReport}
            className="w-full h-14 bg-primary text-white rounded-full font-display text-lg font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform shadow-lg"
          >
            <Send className="w-5 h-5" />
            确认并发送
          </button>
          
          <button 
            onClick={handleCallFamily}
            className="w-full h-14 bg-tertiary-container text-white rounded-full font-display text-lg font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform"
          >
            <PhoneCall className="w-5 h-5 fill-current" />
            立即联系子女
          </button>

          <button 
            onClick={onBack}
            className="w-full h-14 bg-transparent text-on-surface-variant rounded-full text-base font-bold border-2 border-outline-variant/80 active:bg-surface-high transition-colors"
          >
            稍后再说
          </button>
        </div>
      </main>

      {/* Floating Click Feedback Toast Banner */}
      {toastMsg && (
        <div className={`fixed top-8 left-1/2 -translate-x-1/2 z-50 text-white px-6 py-4 rounded-3xl shadow-xl flex items-center gap-3 max-w-[85%] text-lg font-bold border-2 border-white animate-fade-in ${
          toastMsg.type === 'success' 
            ? 'bg-emerald-600 shadow-[0_8px_32px_rgba(16,185,129,0.3)]' 
            : toastMsg.type === 'warn'
            ? 'bg-amber-600 shadow-[0_8px_32px_rgba(245,158,11,0.3)]'
            : 'bg-[#006a65] shadow-[0_8px_32px_rgba(0,106,101,0.3)]'
        }`}>
          <span>{toastMsg.text}</span>
        </div>
      )}
    </div>
  );
}
