import { useState, useEffect } from 'react';
import { ArrowLeft, CheckCircle2, Heart, Info } from 'lucide-react';
import { FamilyMember, HealthTask } from '../types';
import { DbHelper } from '../lib/db';
import { useViewport } from './PhoneViewport';

interface DailyHealthProps {
  user: { uid: string; name: string };
  onBack: () => void;
}

export default function DailyHealth({ user, onBack }: DailyHealthProps) {
  const { embedded } = useViewport();
  const [tasks, setTasks] = useState<HealthTask[]>([]);
  const [members, setMembers] = useState<FamilyMember[]>([]);

  useEffect(() => {
    const unsub = DbHelper.getHealthTasks(user.uid, (data) => {
      setTasks(data);
    });
    return () => unsub();
  }, [user.uid]);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    DbHelper.getFamilyMembers(user.uid, setMembers).then((cleanup) => {
      unsubscribe = cleanup;
    });
    return () => unsubscribe?.();
  }, [user.uid]);

  const handleToggle = async (task: HealthTask) => {
    const nextCompleted = !task.completed;
    await DbHelper.toggleTask(task.id, user.uid, nextCompleted);

    if (nextCompleted) {
      await DbHelper.addStatusLog({
        uid: user.uid,
        date: new Date().toLocaleDateString('zh-CN'),
        time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
        type: 'health',
        emoji: '✅',
        details: `${user.name}已完成健康任务：${task.title}`,
        sentTo: 'all',
        senderUid: user.uid,
        senderName: user.name,
        senderRole: 'elder',
        messageText: task.title,
        eventCode: 'health_task_completed'
      });
    }
  };

  const todayDate = () => {
    const d = new Date();
    const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return `今天 ${d.getMonth() + 1}月${d.getDate()}日 (${week[d.getDay()]})`;
  };

  return (
    <div className={`w-full bg-[#fff8f3] text-on-surface flex flex-col font-sans max-w-[430px] mx-auto relative overflow-hidden ${embedded ? 'h-full' : 'min-h-[100dvh]'}`}>
      
      {/* Top Header */}
      <header className="bg-surface-bright flex items-center w-full px-6 h-16 border-b border-surface-container-high shrink-0 z-40">
        <div className="flex items-center gap-3">
          <button 
            onClick={onBack}
            className="w-10 h-10 flex items-center justify-center rounded-full text-on-surface hover:bg-surface-low transition-colors active:scale-95"
          >
            <ArrowLeft className="w-7 h-7 text-primary" />
          </button>
          <h1 className="font-display text-xl font-bold text-on-surface">日常健康</h1>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 px-6 pb-24 overflow-y-auto no-scrollbar">
        
        {/* Date line header */}
        <div className="py-6 flex justify-center">
          <h2 className="text-xl font-bold text-on-surface-variant bg-white px-5 py-2 rounded-full border border-[#ede1d0]/50 shadow-inner">
            {todayDate()}
          </h2>
        </div>

        {/* Task cards listing */}
        <div className="flex flex-col gap-3">
          {tasks.map(t => (
            <div 
              key={t.id}
              onClick={() => handleToggle(t)}
              className={`rounded-2xl p-5 flex items-center justify-between shadow-[0_4px_24px_rgba(44,167,160,0.03)] border transition-all cursor-pointer select-none active:scale-[0.99] ${
                t.completed 
                  ? 'bg-white border-primary/20 opacity-85 hover:border-primary/30' 
                  : 'bg-white border-[#ede1d0]/50 hover:border-outline-variant'
              }`}
            >
              <div className="flex items-center gap-4">
                {/* Specific pill, water, BP icons */}
                <div className={`w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0 transition-colors ${
                  t.completed ? 'bg-primary/5' : 'bg-secondary-container/10'
                }`}>
                  {t.title.includes('药') ? (
                    <span className="text-2xl">💊</span>
                  ) : t.title.includes('水') ? (
                    <span className="text-2xl">💧</span>
                  ) : t.title.includes('血') ? (
                    <Heart className="w-8 h-8 text-tertiary" />
                  ) : (
                    <Heart className="w-8 h-8 text-primary" />
                  )}
                </div>

                <div>
                  <h3 className={`text-lg font-bold font-display leading-tight ${t.completed ? 'line-through text-on-surface-variant' : 'text-on-surface'}`}>
                    {t.title}
                  </h3>
                  <p className="text-sm text-on-surface-variant mt-1 font-medium">{t.subtitle}</p>
                  <p className="text-xs text-primary font-bold mt-1.5 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    来自{members.some((member) => member.name === t.reminderBy) ? t.reminderBy : members.length > 0 ? '家人' : '安声系统'}的提醒
                  </p>
                </div>
              </div>

              {/* Complete state circle indicator checkbox */}
              {t.completed ? (
                <div className="bg-[#e6f4ea] text-primary px-4 py-2 rounded-full flex items-center gap-1 text-sm font-bold border border-primary/10 animate-fade-in-up">
                  <CheckCircle2 className="w-4 h-4" />
                  已完成
                </div>
              ) : (
                <button 
                  type="button"
                  className="bg-[#fff4e5] text-secondary border border-secondary/20 hover:border-secondary px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-1 active:scale-95 transition-transform shrink-0"
                >
                  去完成
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Dynamic bottom reassuring warnings */}
        <div className="mt-8 bg-[#fff9e6] border border-[#ffb200]/20 rounded-2xl p-5 flex items-start gap-3 shadow-[0_4px_24px_rgba(255,178,0,0.02)]">
          <Info className="w-6 h-6 text-[#ffb200] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-base font-bold text-on-surface leading-normal">
              打卡完成后，{members.length > 0 ? members.map((member) => member.name).join('、') : '已绑定家人'}能实时收到短信和极速通知哦。
            </p>
            <p className="text-sm text-on-surface-variant">
              这能让常年在外的子女倍感踏实与安心！
            </p>
          </div>
        </div>

        {/* Safe watermark */}
        <div className="mt-12 flex justify-center opacity-10">
          <svg viewBox="0 0 24 24" className="w-24 h-24 text-primary" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 14h-2v-2h2v2zm0-4h-2V7h2v5z" />
          </svg>
        </div>
      </main>
    </div>
  );
}
