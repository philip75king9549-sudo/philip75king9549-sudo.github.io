import { useEffect, useState, useRef } from 'react';
import { Share2, RefreshCw, X, AlertTriangle } from 'lucide-react';
import { DbHelper } from '../lib/db';
import { useViewport } from './PhoneViewport';
import {
  DEMO_CHILD_AVATAR,
  DEMO_CHILD_NAME,
  DEMO_CHILD_RELATIONSHIP,
} from '../lib/demoIdentity';

interface AssistanceScreenProps {
  user: { name: string; uid: string };
  onCancel: () => void;
}

export default function AssistanceScreen({ user, onCancel }: AssistanceScreenProps) {
  const { embedded } = useViewport();
  const [requestId, setRequestId] = useState<string | null>(null);
  const [status, setStatus] = useState<'calling' | 'active'>('calling');
  
  const statusRef = useRef<'calling' | 'active'>(status);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    let activeId: string;
    let timer: NodeJS.Timeout;

    const initCall = async () => {
      // Mock calling Đại Hiền /大女儿
      const rid = await DbHelper.requestAssistance(
        user.uid, 
        user.name, 
        'member_1', 
        DEMO_CHILD_NAME,
        'elder'
      );
      setRequestId(rid);
      activeId = rid;

      // Listen for mock change (e.g. child takes control automatically after 6 seconds for the demo preview!)
      // That provides incredibly realistic multi-device simulation feedback!
      timer = setTimeout(async () => {
        setStatus('active');
        await DbHelper.updateAssistanceStatus(rid, 'active');
      }, 7000);
    };

    initCall();

    return () => {
      if (timer) clearTimeout(timer);
      if (activeId && statusRef.current === 'calling') {
        DbHelper.updateAssistanceStatus(activeId, 'cancelled');
      }
    };
  }, [user.uid, user.name]);

  const handleCancelClick = async () => {
    if (requestId) {
      await DbHelper.updateAssistanceStatus(requestId, 'cancelled');
    }
    onCancel();
  };

  return (
    <div className={`w-full bg-[#fff8f3] text-on-surface flex flex-col font-sans max-w-[430px] mx-auto relative overflow-hidden ${embedded ? 'h-full' : 'min-h-[100dvh]'}`}>
      
      {/* Main Content Areas */}
      <main className="flex-1 w-full flex flex-col items-center justify-center px-6 relative z-0 mt-8 overflow-y-auto no-scrollbar">
        
        {/* Status Text Title */}
        <h2 className="font-display text-3xl font-extrabold text-[#006a65] text-center mb-12 animate-pulse">
          {status === 'calling' ? '请求协助中' : '屏幕同步协助中'}
        </h2>

        {/* Dynamic Calling Ripple Animation Blocks */}
        <div className="relative flex items-center justify-center w-64 h-64 mb-10">
          
          {/* Animated concentric rings pulsing around */}
          <div className="absolute inset-0 bg-[#2ca7a0]/15 rounded-full mic-ripple" />
          <div className="absolute inset-4 bg-[#2ca7a0]/25 rounded-full mic-ripple" style={{ animationDelay: '0.4s' }} />
          <div className="absolute inset-8 bg-[#2ca7a0]/35 rounded-full mic-ripple" style={{ animationDelay: '0.8s' }} />

          {/* User profile focus center */}
          <div className="relative w-32 h-32 rounded-full overflow-hidden border-4 border-white shadow-lg bg-surface-container flex items-center justify-center z-10 ring-4 ring-primary-container/20">
            <img 
              alt="女儿" 
              src={DEMO_CHILD_AVATAR}
              className="w-full h-full object-cover" 
            />
          </div>

          {/* Floating Share indicator badge */}
          <div className="absolute bottom-6 right-16 bg-primary text-white w-10 h-10 rounded-full flex items-center justify-center border-2 border-white shadow-md z-20">
            <Share2 className="w-5 h-5 text-white" />
          </div>
        </div>

        {/* Info panel status */}
        <div className="text-center space-y-4 mb-auto pb-12">
          <h3 className="text-xl font-bold font-display text-on-surface">
            {DEMO_CHILD_NAME}（{DEMO_CHILD_RELATIONSHIP}）
          </h3>
          
          <div className="bg-white px-6 py-4 rounded-3xl shadow-sm border border-[#ede1d0]/50 inline-flex flex-col items-center gap-2">
            {status === 'calling' ? (
              <>
                <div className="flex items-center gap-2 font-display text-base font-bold text-primary">
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  正在呼叫苏珊，请稍候...
                </div>
                <p className="text-xs text-on-surface-variant max-w-[220px]">
                  我们正在通知您的大女儿苏珊接通屏幕共享。
                </p>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 font-display text-xl font-bold text-[#ba1a1a] animate-pulse">
                  <AlertTriangle className="w-5 h-5" />
                  女儿苏珊已经接入！
                </div>
                <p className="text-xs text-on-surface-variant max-w-[220px]">
                  您现在无需任何操作，女儿苏珊正在远程指导您。
                </p>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Button Zone cancelled */}
      <div className="w-full px-6 pb-12 pt-6 bg-gradient-to-t from-[#fff8f3] via-[#fff8f3] to-transparent relative z-20">
        <button 
          onClick={handleCancelClick}
          className="w-full h-16 bg-[#ba1a1a] text-white rounded-2xl flex items-center justify-center gap-3 shadow-[0_8px_30px_rgba(186,26,26,0.18)] active:scale-[0.98] transition-transform duration-200 group font-bold text-lg font-display"
        >
          <X className="w-7 h-7" />
          {status === 'calling' ? '取消请求' : '断开屏幕协助'}
        </button>
      </div>
    </div>
  );
}
