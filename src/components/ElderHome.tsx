import { useState, useEffect } from 'react';
import { Settings, CheckCircle, Heart, ShieldAlert, Award, ChevronRight, HelpCircle, LogOut, ChevronLeft, UserRound } from 'lucide-react';
import { HealthTask, StatusLog } from '../types';
import { DbHelper } from '../lib/db';
import { useViewport } from './PhoneViewport';
import ElderScreenShell from './ElderScreenShell';

interface ElderHomeProps {
  user: { name: string; phone: string; uid: string; avatar: string };
  onNavigate: (page: string) => void;
  onLogout: () => void;
  fontSize: number;
  mode?: 'standalone' | 'embedded';
  view?: 'home' | 'settings';
  onViewChange?: (view: 'home' | 'settings') => void;
  onFontSizeChange?: (fontSize: number) => void;
  soundEnabled?: boolean;
  onSoundEnabledChange?: (enabled: boolean) => void;
}

export default function ElderHome({
  user,
  onNavigate,
  onLogout,
  fontSize,
  mode,
  view,
  onViewChange,
  onFontSizeChange,
  soundEnabled: controlledSoundEnabled,
  onSoundEnabledChange
}: ElderHomeProps) {
  const { embedded } = useViewport();
  const [tasks, setTasks] = useState<HealthTask[]>([]);
  const [statusLogs, setStatusLogs] = useState<StatusLog[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [localSoundEnabled, setLocalSoundEnabled] = useState(true);
  const [localFontSize, setLocalFontSize] = useState(fontSize);
  const soundEnabled = controlledSoundEnabled ?? localSoundEnabled;
  const storedProfile = (() => {
    try {
      return JSON.parse(localStorage.getItem('ansheng_demo_elder_profile') || 'null') as { name?: string; phone?: string } | null;
    } catch {
      return null;
    }
  })();
  const displayName = storedProfile?.name || user.name;
  const displayPhone = storedProfile?.phone || user.phone;
  const displayAvatar = (storedProfile as { avatar?: string } | null)?.avatar || user.avatar;

  useEffect(() => {
    if (view) {
      setShowSettings(view === 'settings');
    }
  }, [view]);

  useEffect(() => {
    setLocalFontSize(fontSize);
  }, [fontSize]);

  const changeFontSize = (nextFontSize: number) => {
    setLocalFontSize(nextFontSize);
    onFontSizeChange?.(nextFontSize);
  };

  const changeSoundEnabled = (enabled: boolean) => {
    setLocalSoundEnabled(enabled);
    onSoundEnabledChange?.(enabled);
  };

  const changeView = (nextView: 'home' | 'settings') => {
    setShowSettings(nextView === 'settings');
    onViewChange?.(nextView);
  };

  // Load physical checklist tasks and peace logs
  useEffect(() => {
    const unsubTasks = DbHelper.getHealthTasks(user.uid, (tList) => {
      setTasks(tList);
    });
    const unsubLogs = DbHelper.getStatusLogs(user.uid, (lList) => {
      setStatusLogs(lList);
    });

    return () => {
      unsubTasks();
      unsubLogs();
    };
  }, [user.uid]);

  const todayStr = () => {
    const d = new Date();
    const week = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    return `${d.getMonth() + 1}月${d.getDate()}日 ${week[d.getDay()]}`;
  };

  const completedTodayTasks = tasks.filter(t => t.completed).length;
  const isSafeToday = statusLogs.some(l => {
    const logDate = new Date(l.timestamp).toDateString();
    const todayDate = new Date().toDateString();
    return logDate === todayDate && l.type === 'safe';
  });

  if (showSettings) {
    return (
      <ElderScreenShell
        mode={mode}
        header={
          <header className="bg-surface-bright/95 backdrop-blur px-6 h-16 flex justify-between items-center border-b border-surface-container-high shrink-0 z-40">
            <button 
              onClick={() => changeView('home')}
              className="w-10 h-10 flex items-center justify-start text-[#006a65] active:scale-95 transition-transform cursor-pointer"
            >
              <ChevronLeft className="w-8 h-8" />
            </button>
            <h1 className="text-xl font-bold font-display text-primary">设置</h1>
            <div className="w-10" /> {/* Spacer */}
          </header>
        }
      >
        <div className="px-6 py-4 flex flex-col gap-6">
          {/* Profile */}
          <section className="flex items-center gap-4 p-4 rounded-3xl bg-white shadow-sm border border-[#ede1d0]/50">
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#f3e6d6]">
              <img 
                alt="头" 
                src={displayAvatar}
                className="w-full h-full object-cover" 
              />
            </div>
            <div>
              <h2 className="text-xl font-bold font-display text-on-surface">{displayName}</h2>
              <p className="text-sm text-on-surface-variant mt-1 flex items-center gap-1">
                账号: {displayPhone}
              </p>
            </div>
          </section>

          {/* Settings Lists */}
          <section className="flex flex-col gap-3">
            <button
              onClick={() => onNavigate('elder-account-settings')}
              className="bg-white rounded-2xl p-5 shadow-sm flex items-center justify-between border border-[#ede1d0]/30 active:bg-surface-low transition-colors text-left"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-[#006a65]/10 text-primary flex items-center justify-center">
                  <UserRound className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-base font-bold text-on-surface block">账号与个人资料</span>
                  <span className="text-xs text-on-surface-variant block mt-0.5">姓名、手机号与登录保护</span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-outline-variant" />
            </button>

            {/* Font Size Setting */}
            <div className="bg-white rounded-3xl p-5 shadow-sm flex flex-col gap-4 border border-[#ede1d0]/30">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-[#006a65]/10 text-primary flex items-center justify-center">
                  <span className="text-lg font-bold">A</span>
                </div>
                <label className="text-base font-bold text-on-surface" htmlFor="fs-slider">
                  字体大小
                </label>
              </div>
              <div className="flex items-center gap-4 px-2">
                <span className="text-sm text-on-surface-variant">小</span>
                <input 
                  id="fs-slider"
                  type="range" 
                  min="0" 
                  max="4" 
                  value={localFontSize}
                  onChange={(e) => changeFontSize(parseInt(e.target.value))}
                  className="flex-1 accent-primary h-2 bg-outline-variant/30 rounded-lg appearance-none cursor-pointer"
                />
                <span className="text-xl font-bold text-on-surface">大</span>
              </div>
            </div>

            {/* Sound Notification Toggle */}
            <div className="bg-white rounded-3xl p-5 shadow-sm flex items-center justify-between border border-[#ede1d0]/30">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-[#006a65]/10 text-primary flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
                <span className="text-base font-bold text-on-surface">声音提醒</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={soundEnabled}
                  onChange={() => changeSoundEnabled(!soundEnabled)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-outline-variant/50 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
              </label>
            </div>

            {/* Update Checker */}
            <button 
              onClick={() => alert('您当前已是最新版 (v1.2.0)')}
              className="bg-white rounded-2xl p-5 shadow-sm flex items-center justify-between border border-[#ede1d0]/30 active:bg-surface-low transition-colors text-left"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-[#006a65]/10 text-primary flex items-center justify-center">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-base font-bold text-on-surface block font-sans">检查更新</span>
                  <span className="text-xs text-on-surface-variant block mt-0.5">当前版本: v1.2.0</span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-outline-variant" />
            </button>
          </section>

          {/* Logout Action */}
          <div className="mt-6">
            <button 
              onClick={onLogout}
              className="w-full py-4 rounded-full border-2 border-[#ba1a1a] text-[#ba1a1a] font-bold text-lg flex items-center justify-center gap-2 hover:bg-[#ba1a1a]/5 transition-colors shadow-sm cursor-pointer"
            >
              <LogOut className="w-5 h-5" />
              退出登录
            </button>
          </div>
        </div>
      </ElderScreenShell>
    );
  }

  return (
    <ElderScreenShell
      mode={mode}
      showBottomNav={true}
      activeTab="home"
      onNavigate={onNavigate}
      header={
        <header className="bg-surface-bright/95 backdrop-blur px-6 py-4 flex justify-between items-center border-b border-surface-container-high shrink-0 z-40">
          <div className="flex items-center gap-3">
            <div 
              onClick={() => changeView('settings')}
              className="w-10 h-10 rounded-full overflow-hidden border-2 border-primary-container/40 active:scale-95 transition-transform cursor-pointer"
            >
              <img 
                alt="Profile Pic" 
                src={displayAvatar}
                className="w-full h-full object-cover" 
              />
            </div>
            <h1 className="font-display text-2xl font-bold text-primary">{displayName}</h1>
          </div>
          
          <button 
            aria-label="设置"
            onClick={() => changeView('settings')}
            className="w-10 h-10 flex items-center justify-center text-[#006a65] hover:opacity-80 transition-opacity active:scale-95 cursor-pointer"
          >
            <Settings className="w-6 h-6" />
          </button>
        </header>
      }
    >
      <div className="px-6 pt-6 flex flex-col gap-6">
        {/* Date & Greeting */}
        <div className="space-y-1 animate-fade-in-up">
          <p className="text-[#3d4948] text-base">{todayStr()}</p>
          <h2 className="text-3xl font-bold font-display text-on-surface">早上好，张爷爷</h2>
        </div>

        {/* Primary Functional Grid */}
        <div className="grid grid-cols-2 gap-4">
          
          {/* 1. 报个平安 */}
          <button 
            onClick={() => onNavigate('report-safe')}
            className="bg-[#2ca7a0] text-white rounded-2xl p-5 flex flex-col items-center justify-center gap-4 aspect-square shadow-[0_4px_24px_rgba(44,167,160,0.15)] active:scale-95 transition-transform cursor-pointer"
          >
            <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center">
              <Award className="w-8 h-8" />
            </div>
            <span className="text-[#fff] text-lg font-bold font-display">报个平安</span>
          </button>

          {/* 2. 想说句话 */}
          <button 
            onClick={() => onNavigate('say-phrase')}
            className="bg-[#fdb16a] text-[#2e1600] rounded-2xl p-5 flex flex-col items-center justify-center gap-4 aspect-square shadow-[0_4px_24px_rgba(253,177,106,0.15)] active:scale-95 transition-transform cursor-pointer"
          >
            <div className="w-14 h-14 bg-white/40 rounded-full flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-8 h-8 text-[#8a5010]" fill="currentColor">
                <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
              </svg>
            </div>
            <span className="text-[#4e2200] text-lg font-bold font-display">想说句话</span>
          </button>

          {/* 3. 日常健康 */}
          <button 
            onClick={() => onNavigate('daily-health')}
            className="bg-[#86f5ed] text-[#00201e] rounded-2xl p-5 flex flex-col items-center justify-center gap-4 aspect-square shadow-[0_4px_24px_rgba(134,245,237,0.15)] active:scale-95 transition-transform cursor-pointer"
          >
            <div className="w-14 h-14 bg-black/5 rounded-full flex items-center justify-center">
              <Heart className="w-8 h-8 text-[#00504c]" />
            </div>
            <span className="text-[#003633] text-lg font-bold font-display">日常健康</span>
          </button>

          {/* 4. 紧急求助 (SOS) */}
          <button 
            onClick={() => onNavigate('sos-screen')}
            className="bg-[#ff6254] text-white rounded-2xl p-5 flex flex-col items-center justify-center gap-4 aspect-square shadow-[0_4px_24px_rgba(255,98,84,0.3)] active:scale-95 transition-transform relative overflow-hidden group sos-ring-active cursor-pointer"
          >
            <div className="w-14 h-14 bg-white/30 rounded-full flex items-center justify-center">
              <ShieldAlert className="w-8 h-8 text-white" />
            </div>
            <span className="text-white text-lg font-bold font-display">紧急求助</span>
            <span className="text-xs opacity-90 mt-[-8px]">安全防护中</span>
          </button>
        </div>

        {/* Status Reassurance Card */}
        <div className="bg-surface-low rounded-2xl p-5 flex items-start gap-4 border border-outline-variant/30 mt-2 shadow-[0_4px_20px_rgba(0,106,101,0.03)] card-shadow">
          <div className="w-12 h-12 bg-primary-container/20 text-[#006a65] rounded-full flex items-center justify-center shrink-0">
            <CheckCircle className="w-6 h-6 text-[#006a65]" />
          </div>
          <div>
            <h3 className="text-base font-bold text-on-surface mb-1 font-sans">
              今日状态：{isSafeToday ? '已报平安' : '待报平安'}
            </h3>
            <p className="text-sm text-on-surface-variant leading-relaxed font-sans">
              {isSafeToday 
                ? '您今天已报平安，孩子们都很放心。下一顿吃药提醒时间是中午 12:00。' 
                : '今天还未给子女报平安哦，点击上方“报个平安”，一键免去晚辈牵挂！'
              }
            </p>
          </div>
        </div>

        {/* Reminders widget */}
        <div 
          onClick={() => onNavigate('daily-health')}
          className="bg-surface-high/60 active:bg-surface-highest/80 transition-colors rounded-2xl p-4 flex justify-between items-center cursor-pointer border border-[#ede1d0]/50"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#006a65]/10 flex items-center justify-center">
              <Heart className="w-4.5 h-4.5 text-[#006a65]" />
            </div>
            <span className="text-base font-semibold text-on-surface font-sans">
              日常健康：今日任务 ({completedTodayTasks}/{tasks.length})
            </span>
          </div>
          <div className="flex items-center gap-1 text-outline">
            {tasks.some(t => !t.completed) ? (
              <span className="text-xs font-bold text-secondary bg-[#fff2e1] px-2.5 py-1 rounded-full border border-[#fdb16a]/15 animate-pulse">
                有待完成
              </span>
            ) : (
              <span className="text-xs font-bold text-[#006a65] bg-[#e6f4ea] px-2.5 py-1 rounded-full border border-[#006a65]/15">
                已全完成
              </span>
            )}
            <ChevronRight className="w-5 h-5 text-outline-variant" />
          </div>
        </div>
      </div>
    </ElderScreenShell>
  );
}
