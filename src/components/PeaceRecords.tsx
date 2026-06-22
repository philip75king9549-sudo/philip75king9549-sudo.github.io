import { useEffect, useState } from 'react';
import { ArrowLeft, Clock, Calendar, CheckCircle2, AlertTriangle, Smile } from 'lucide-react';
import { StatusLog } from '../types';
import { DbHelper } from '../lib/db';
import { useViewport } from './PhoneViewport';

interface PeaceRecordsProps {
  user: { uid: string };
  onBack: () => void;
}

export default function PeaceRecords({ user, onBack }: PeaceRecordsProps) {
  const { embedded } = useViewport();
  const [logs, setLogs] = useState<StatusLog[]>([]);

  useEffect(() => {
    const unsub = DbHelper.getStatusLogs(user.uid, (data) => {
      setLogs(data);
    });
    return () => unsub();
  }, [user.uid]);

  // Seed standard helper logs if db has 0 logs, just for aesthetic preview
  const getRenderLogs = () => {
    if (logs.length > 0) return logs;
    
    // Default gorgeous lists
    return [
      {
        id: 'mock_1',
        uid: user.uid,
        date: '5月28日',
        time: '上午 09:30',
        type: 'safe',
        emoji: '☺',
        details: '我今天过得挺好，平安无事。已告知：所有人',
        timestamp: Date.now()
      },
      {
        id: 'mock_2',
        uid: user.uid,
        date: '5月27日',
        time: '上午 08:45',
        type: 'safe',
        emoji: '☺',
        details: '我今天过得挺好，平安无事。已告知：所有人',
        timestamp: Date.now() - 24 * 60 * 60 * 1000
      },
      {
        id: 'mock_3',
        uid: user.uid,
        date: '5月26日',
        time: '下午 14:15',
        type: 'discomfort',
        emoji: '⚠',
        details: '身体有些不舒服：[温热发烧/感冒]。已求助：女儿大姐',
        timestamp: Date.now() - 2 * 24 * 60 * 60 * 1000
      },
      {
        id: 'mock_4',
        uid: user.uid,
        date: '5月25日',
        time: '上午 09:05',
        type: 'safe',
        emoji: '☺',
        details: '我今天过得挺好，平安无事。已告知：儿子大强',
        timestamp: Date.now() - 3 * 24 * 60 * 60 * 1000
      },
      {
        id: 'mock_5',
        uid: user.uid,
        date: '5月24日',
        time: '上午 08:50',
        type: 'safe',
        emoji: '☺',
        details: '我今天过得挺好，平安无事。已告知：所有人',
        timestamp: Date.now() - 4 * 24 * 60 * 60 * 1000
      }
    ] as StatusLog[];
  };

  return (
    <div className={`w-full bg-[#fff8f3] text-on-surface flex flex-col font-sans max-w-[430px] mx-auto relative overflow-hidden ${embedded ? 'h-full' : 'min-h-[100dvh]'}`}>
      
      {/* Top Header App Bar */}
      <header className="flex items-center w-full px-6 h-16 bg-[#fff8f3]/90 backdrop-blur-md z-20 shrink-0 border-b border-surface-container-high/40">
        <button 
          onClick={onBack}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-white active:scale-95 transition-transform shrink-0 border border-[#ede1d0]/50"
        >
          <ArrowLeft className="w-5 h-5 text-primary" />
        </button>
        <h1 className="ml-4 font-display text-xl font-bold text-on-surface tracking-tight">平安记录</h1>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 px-6 pt-4 pb-28 flex flex-col gap-4 overflow-y-auto no-scrollbar">
          
          {/* Summary title */}
          <div className="mb-2 px-1">
            <p className="text-sm font-semibold text-on-surface-variant flex items-center gap-1">
              <Calendar className="w-4 h-4 text-primary" />
              最近 7 天的防走失与打卡状态
            </p>
          </div>

          {/* Cards rendering */}
          {getRenderLogs().map((l) => {
            const isAlert = l.type === 'discomfort' || l.type === 'sos';
            return (
              <button 
                key={l.id}
                onClick={() => alert(`报告详情：\n${l.details}\n时间：${l.date} ${l.time}`)}
                className={`w-full text-left flex items-center justify-between p-5 rounded-[22px] shadow-[0_4px_20px_rgba(0,106,101,0.02)] active:scale-[0.98] transition-transform duration-200 border ${
                  isAlert 
                    ? 'bg-error-container border-red-200' 
                    : 'bg-white border-[#ede1d0]/50'
                }`}
              >
                <div className="flex flex-col gap-2">
                  <span className={`text-lg font-bold font-display uppercase ${isAlert ? 'text-[#93000a]' : 'text-on-surface'}`}>
                    {l.date}
                    {!isAlert && l.id === 'mock_1' && (
                      <span className="text-xs font-bold text-primary bg-[#e6f4ea] ml-2 px-2 py-0.5 rounded-full border border-primary/10">今天</span>
                    )}
                  </span>
                  
                  <div className="flex items-center gap-1.5 text-on-surface-variant text-sm">
                    <Clock className="w-4 h-4 text-outline" />
                    <span>{l.time} {l.type === 'safe' ? '上报平安' : l.type === 'voice' ? '快捷留言' : '告急救助'}</span>
                  </div>
                </div>

                {/* Big emoji center holder */}
                <div className={`w-16 h-16 rounded-full flex items-center justify-center shadow-sm shrink-0 bg-surface-warm ${
                  isAlert ? 'text-red-600 scale-102 border border-red-200 animate-pulse' : 'text-primary'
                }`}>
                  {isAlert ? (
                    <AlertTriangle className="w-8 h-8 text-current" />
                  ) : (
                    <span className="text-3xl font-display">☺</span>
                  )}
                </div>
              </button>
            );
          })}

          <div className="h-8" />
        </main>
    </div>
  );
}
