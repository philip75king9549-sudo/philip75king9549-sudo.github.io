import React, { useState, useEffect } from 'react';
import { 
  Smartphone, 
  MessageSquare, 
  Settings as SettingsIcon, 
  Camera, 
  Wifi, 
  Battery, 
  ArrowLeft, 
  Tv, 
  ChevronRight, 
  Check, 
  Volume2, 
  HelpCircle,
  Eye,
  RefreshCw,
  PhoneCall
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DbHelper } from '../lib/db';

interface SimulatedHomeScreenProps {
  role: 'elder' | 'child';
  onOpenApp: () => void;
  isAssistanceActive?: boolean;
  fontSize?: number;
  onChangeFontSize?: (idx: number) => void;
  user: { name: string; uid: string };
  // Remote state sync callback to update Elder's active step if children clicks remotely
  onRemoteStepUpdate?: (step: any) => void;
  currentElderStep?: string;
  syncedPage?: number;
  syncedSubApp?: 'none' | 'wechat' | 'settings' | 'camera';
  onLauncherStateChange?: (state: {
    page: number;
    subApp: 'none' | 'wechat' | 'settings' | 'camera';
  }) => void;
}

export default function SimulatedHomeScreen({
  role,
  onOpenApp,
  isAssistanceActive = false,
  fontSize = 2,
  onChangeFontSize,
  user,
  onRemoteStepUpdate,
  currentElderStep = 'elder-home',
  syncedPage,
  syncedSubApp,
  onLauncherStateChange
}: SimulatedHomeScreenProps) {
  // Launcher active mock app detail view ('none' matches the desktop background launcher)
  const [activeSubApp, setActiveSubApp] = useState<'none' | 'wechat' | 'settings' | 'camera'>('none');
  const [systemVolume, setSystemVolume] = useState<number>(85);
  const [wechatChat, setWechatChat] = useState<Array<{ sender: 'me' | 'child'; text: string; time: string }>>([
    { sender: 'child', text: '安声提示：大强为您开启了本季健康关护计划，记得每天去「安声守护」查看您的小打卡哦！', time: '10:14' },
    { sender: 'child', text: '爸，今天感觉怎么样？要是哪里不舒服直接用安声的暖心语音和我说，或者点击大红色的一键报平安哈！', time: '10:15' },
  ]);
  const [wechatInput, setWechatInput] = useState('');
  const [timeStr, setTimeStr] = useState('10:18');

  // Multi-page sliding state & gesture support
  const [currentPage, setCurrentPage] = useState<number>(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  useEffect(() => {
    if (syncedPage !== undefined) {
      setCurrentPage(syncedPage);
    }
  }, [syncedPage]);

  useEffect(() => {
    if (syncedSubApp !== undefined) {
      setActiveSubApp(syncedSubApp);
    }
  }, [syncedSubApp]);

  const changePage = (page: number) => {
    setCurrentPage(page);
    onLauncherStateChange?.({ page, subApp: activeSubApp });
  };

  const changeSubApp = (subApp: 'none' | 'wechat' | 'settings' | 'camera') => {
    setActiveSubApp(subApp);
    onLauncherStateChange?.({ page: currentPage, subApp });
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX - touchEndX;
    if (diff > 40) {
      changePage(1);
    } else if (diff < -40) {
      changePage(0);
    }
    setTouchStartX(null);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setTouchStartX(e.clientX);
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (touchStartX === null) return;
    const diff = touchStartX - e.clientX;
    if (diff > 40) {
      changePage(1);
    } else if (diff < -40) {
      changePage(0);
    }
    setTouchStartX(null);
  };

  // Sync clock time
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleSendWechat = async () => {
    if (!wechatInput.trim()) return;
    const now = new Date();
    const time = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    const newMsg = { sender: 'me' as const, text: wechatInput.trim(), time };
    setWechatChat(prev => [...prev, newMsg]);
    const txt = wechatInput.trim();
    setWechatInput('');

    // Synchronize this action into public database status logs which child will instantly see!
    try {
      await DbHelper.addStatusLog({
        uid: role === 'elder' ? user.uid : 'elder_sim_uid',
        date: '今天',
        time,
        type: 'voice',
        emoji: '💬',
        details: `长辈在模拟微信发送：「${txt}」`,
        sentTo: 'all',
        senderUid: user.uid,
        senderName: user.name,
        senderRole: role,
        messageText: txt,
        messageKind: 'text'
      });
    } catch (e) {
      console.error(e);
    }
  };

  // Quick reply messages
  const quickReplies = [
    '我今天特别好，不要担心！',
    '刚吃过早饭，药也按时吃了。',
    '今天太阳不错，我准备去楼下散散步。',
    '大强，安声的特大字体真的很方便！'
  ];

  const handleQuickReplyClick = async (text: string) => {
    const now = new Date();
    const time = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    setWechatChat(prev => [...prev, { sender: 'me', text, time }]);

    // Synchronize this action into status logs
    try {
      await DbHelper.addStatusLog({
        uid: role === 'elder' ? user.uid : 'elder_sim_uid',
        date: '今天',
        time,
        type: 'voice',
        emoji: '💬',
        details: `长辈微信快捷回复：「${text}」`,
        sentTo: 'all',
        senderUid: user.uid,
        senderName: user.name,
        senderRole: role,
        messageText: text,
        messageKind: 'text'
      });
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="w-full h-full flex flex-col relative select-none" style={{
      background: 'linear-gradient(to bottom, #1d2a44, #1a3c40, #2c4a3e)',
      backgroundSize: 'cover'
    }}>
      {/* 1. Status Bar Wrapper */}
      <div className="w-full px-5 pt-3 pb-1 flex justify-between items-center text-white/90 text-xs font-mono z-40 select-none">
        <span className="font-bold flex items-center gap-1">
          {timeStr}
          {isAssistanceActive && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] bg-red-600 text-white animate-pulse font-sans font-bold">
              同屏中 🟢
            </span>
          )}
        </span>
        
        <div className="flex items-center gap-2">
          {isAssistanceActive && (
            <div className="flex items-center gap-1 bg-white/10 px-2 py-0.5 rounded-full text-[10px] font-sans font-medium text-emerald-300">
              <Tv className="w-3 h-3 text-emerald-400 animate-pulse" />
              <span>大强代理控制中</span>
            </div>
          )}
          <Wifi className="w-4 h-4 text-white/90" />
          <Battery className="w-4 h-4 text-white/90" />
          <span className="text-[10px]">4G</span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* Render App Detail View */}
        {activeSubApp === 'wechat' ? (
          <motion.div 
            key="wechat"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="flex-1 flex flex-col bg-[#ecedf1] text-gray-800 z-10 overflow-hidden"
          >
            {/* WeChat Header */}
            <header className="h-14 bg-[#ededed] px-4 border-b border-gray-200/80 flex items-center justify-between shrink-0">
              <button 
                onClick={() => changeSubApp('none')}
                className="flex items-center justify-center text-gray-700 h-9 px-2 bg-gray-200/55 hover:bg-gray-200 rounded-lg text-xs font-bold"
              >
                <ArrowLeft className="w-4 h-4 mr-1" />
                返回桌面
              </button>
              <h2 className="text-sm font-black text-gray-900">沟通微信 (大强)</h2>
              <div className="w-14" />
            </header>

            {/* WeChat messages viewport */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 no-scrollbar">
              {wechatChat.map((msg, i) => (
                <div key={i} className={`flex ${msg.sender === 'me' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-2xl p-3 shadow-2xs text-xs.5 ${
                    msg.sender === 'me' 
                      ? 'bg-[#95ec69] text-gray-950 font-bold rounded-tr-none' 
                      : 'bg-white text-gray-900 font-semibold rounded-tl-none'
                  }`}>
                    <p className="leading-snug break-all">{msg.text}</p>
                    <span className="text-[9px] text-gray-400 block text-right mt-1 font-mono font-medium">{msg.time}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick replies dock */}
            <div className="px-3 py-2 bg-gray-50 border-t border-gray-200 flex flex-nowrap gap-2 overflow-x-auto no-scrollbar shrink-0">
              {quickReplies.map((reply, index) => (
                <button 
                  key={index}
                  onClick={() => handleQuickReplyClick(reply)}
                  className="px-3 py-1.5 bg-white border border-gray-200 hover:border-emerald-500 rounded-full text-[11px] font-bold text-gray-700 whitespace-nowrap active:scale-95 transition"
                >
                  {reply}
                </button>
              ))}
            </div>

            {/* WeChat Input controls */}
            <div className="h-15 px-3 bg-[#f7f7f7] border-t border-gray-200 flex items-center gap-2 shrink-0">
              <input 
                type="text"
                placeholder="发送微信消息给大强..."
                value={wechatInput}
                onChange={(e) => setWechatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSendWechat();
                }}
                className="flex-1 h-9 bg-white px-3.5 border border-gray-300/80 rounded-lg text-xs text-gray-850 placeholder:text-gray-300 focus:outline-none"
              />
              <button 
                onClick={handleSendWechat}
                className="h-9 px-4 bg-[#07c160] hover:bg-[#06ae56] text-white font-extrabold rounded-lg text-xs active:scale-95 transition"
              >
                发送
              </button>
            </div>
          </motion.div>
        ) : activeSubApp === 'settings' ? (
          <motion.div 
            key="settings"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="flex-1 flex flex-col bg-[#f3f4f6] text-gray-800 z-10 overflow-hidden"
          >
            {/* Settings Header */}
            <header className="h-14 bg-white border-b border-gray-200 px-4 flex items-center justify-between shrink-0">
              <button 
                onClick={() => changeSubApp('none')}
                className="flex items-center justify-center text-gray-700 h-9 px-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs font-bold"
              >
                <ArrowLeft className="w-4 h-4 mr-1" />
                返回桌面
              </button>
              <h2 className="text-sm font-black text-gray-900">系统设置</h2>
              <div className="w-14" />
            </header>

            {/* Settings Main Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
              
              <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3 shadow-xs">
                <span className="text-[11px] font-black tracking-widest text-[#006a65] block uppercase">系统显示参数</span>
                
                {/* FontSize Controller */}
                <div className="space-y-2 pt-2">
                  <div className="flex justify-between text-xs.5 font-bold text-gray-800">
                    <span className="flex items-center gap-1.5">
                      <Eye className="w-4.5 h-4.5 text-[#006a65]" />
                      系统显示字体大小
                    </span>
                    <span className="text-xs text-[#006a65] bg-[#e6f4ea] px-2.5 py-0.5 rounded-full font-black">
                      {fontSize === 0 ? '标准字体' : fontSize === 1 ? '中号大字' : fontSize === 2 ? '特大关怀' : fontSize === 3 ? '超级大字' : '至尊巨无霸'}
                    </span>
                  </div>
                  
                  {onChangeFontSize ? (
                    <div className="flex items-center gap-2 mt-3 bg-[#fff8f3] p-3 rounded-xl border border-[#ede1d0]/50">
                      <span className="text-xs font-bold text-gray-400">A-</span>
                      <div className="flex-1 flex items-center justify-between relative px-2">
                        {/* Track slider */}
                        <div className="absolute left-2 right-2 h-1 bg-gray-200/80 rounded z-0" />
                        {[0, 1, 2, 3, 4].map((idx) => (
                          <button 
                            key={idx}
                            onClick={() => onChangeFontSize(idx)}
                            className={`w-6 h-6 rounded-full border-2 flex items-center justify-center font-bold text-[10px] z-10 transition-transform active:scale-125 duration-150 ${
                              fontSize === idx 
                                ? 'bg-[#006a65] border-white text-white shadow-md scale-110' 
                                : 'bg-white border-gray-300 text-gray-600 hover:border-gray-400'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        ))}
                      </div>
                      <span className="text-lg font-black text-gray-800">A+</span>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 italic">在客户端主界面可以配置字体大小</p>
                  )}
                  <p className="text-[10px] text-gray-500 leading-normal pl-1 pt-1">
                    💡 **同端协作演示**：子女端在协助模式下可以直接操作这个滑块，帮长辈实时放大字体，解决老人看不清字体的千古难题！
                  </p>
                </div>
              </div>

              {/* Volume Controller block */}
              <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3.5 shadow-xs">
                <span className="text-[11px] font-black tracking-widest text-[#006a65] uppercase">系统音频辅助</span>
                <div className="flex justify-between items-center text-xs.5 font-bold text-gray-800">
                  <span className="flex items-center gap-1.5">
                    <Volume2 className="w-4.5 h-4.5 text-[#006a65]" />
                    特大外放媒体音量
                  </span>
                  <span className="text-[#006a65] font-black">{systemVolume}%</span>
                </div>
                
                <input 
                  type="range"
                  min="30"
                  max="100"
                  value={systemVolume}
                  onChange={(e) => setSystemVolume(Number(e.target.value))}
                  className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#006a65]"
                />
                
                <span className="text-[10px] block text-amber-700 bg-amber-50 rounded-lg p-2.5 font-medium leading-normal border border-amber-100">
                  🔊 守护音量已增强！长辈接听安声消息、打卡播报时，将自动放大到超大音量，避免漏听。
                </span>
              </div>

              {/* Assistance Status Card info */}
              <div className="bg-white rounded-2xl border border-gray-100 p-4.5 text-center text-xs space-y-2 shadow-xs">
                <p className="font-bold text-gray-700">安声守护远程支持服务</p>
                {isAssistanceActive ? (
                  <div className="text-emerald-700 bg-emerald-50 border border-emerald-100 p-3 rounded-xl font-bold flex items-center justify-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    苏珊（女儿）正在安全代理控制
                  </div>
                ) : (
                  <p className="text-gray-400 leading-normal text-[11px] font-medium">若您看不懂设置该放哪里，可以让孩子们在「安声」极速连线，一键接管大屏为您操控。</p>
                )}
              </div>
            </div>
          </motion.div>
        ) : activeSubApp === 'camera' ? (
          <motion.div 
            key="camera"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="flex-1 flex flex-col bg-black text-white z-10 overflow-hidden"
          >
            {/* Camera Header */}
            <header className="h-14 bg-black/60 px-4 flex items-center justify-between shrink-0 border-b border-white/10">
              <button 
                onClick={() => changeSubApp('none')}
                className="flex items-center justify-center text-white h-9 px-3 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-bold"
              >
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                返回桌面
              </button>
              <h2 className="text-sm font-bold tracking-wide">摄影相机 / 全家福</h2>
              <div className="w-14" />
            </header>

            {/* Camera content area */}
            <div className="flex-1 flex flex-col justify-between items-center py-6 px-4">
              
              <div className="w-full max-w-[280px] aspect-square rounded-2xl border-2 border-white/20 overflow-hidden bg-gray-900 shadow-xl flex items-center justify-center">
                <img 
                  alt="全家福" 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuDa2CKi1qdK2wCN8SZwI9qe8CONkIsvWheELALEZFjA635jVciq696hepTGgAuJgonNzgy4AYu7I0RsUUjgdMicFPKGRewIZX0kO3v8bzVNNMsqEDbLpniCLvqMWBMWrw5OBHRe_CTmjW_Y4ITh4cWSwONvHvao2IUBBndT3bSQWJxOKz6Cip-6NAc67xdapIgj2b_MwEvkpNT-auykWTJnUEkbwtthI6fSwQvoA-CnUSCGbvyoHXSsvreoQ-2G0jZKgxz1rI97-ZYd"
                  className="w-full h-full object-cover" 
                />
              </div>

              <div className="space-y-1 px-4 text-center">
                <p className="text-xs text-white/95 font-bold">【模拟系统相机相册】</p>
                <p className="text-[10px] text-white/60 leading-normal">
                  孩子们可以用安声守护端连接上您的摄影相册，和您一边视频，一边和您讲解如何翻看旧相册、裁剪最美的夕阳照！
                </p>
              </div>

              {/* Shot button mockup */}
              <div className="flex justify-center items-center w-20 h-20 rounded-full border-4 border-white/40 p-1 cursor-pointer active:scale-95 transition-all">
                <div className="w-full h-full bg-white rounded-full flex items-center justify-center text-black font-extrabold text-[10px] uppercase">
                  SHOT
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          /* Main OS Launcher Desktop */
          <motion.div 
            key="launcher"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col px-5 pt-6 pb-8 z-10 select-none overflow-hidden"
          >
            {/* Launcher Widget Card panel */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4.5 border border-white/15 text-white space-y-2.5 mt-1 shadow-md mb-6 relative">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] font-black tracking-widest text-[#00ebd7] uppercase">系统主桌面 · 关怀服务包</p>
                  <h3 className="text-2xl font-black font-mono tracking-tight mt-1">{timeStr}</h3>
                  <p className="text-[11px] text-white/70 font-semibold mt-0.5">6月17日 星期三 · 晴天 26℃</p>
                </div>
                <div className="text-right">
                  <span className="text-2xl block animate-pulse">☀️</span>
                  <span className="text-[9px] bg-emerald-500 text-white font-extrabold px-2 py-0.5 rounded-full select-none mt-1 inline-block">优级空气</span>
                </div>
              </div>
              <div className="border-t border-white/10 pt-2 flex items-center justify-between text-[10.5px] text-white/80 font-bold">
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00ebd7] animate-ping" />
                  辅佐代理：系统直连畅通
                </span>
                <span>上海黄浦</span>
              </div>
            </div>

            {/* Sliding pages container */}
            <div 
              className="flex-1 relative overflow-hidden flex flex-col justify-center select-none"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              onMouseDown={handleMouseDown}
              onMouseUp={handleMouseUp}
            >
              {/* Left & Right overlay quick-click arrows for easy desktop/iframe interaction */}
              <button 
                onClick={(e) => { e.stopPropagation(); changePage(0); }}
                className={`absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/30 text-white font-extrabold flex items-center justify-center z-30 transition-opacity duration-200 ${currentPage === 0 ? 'opacity-0 pointer-events-none' : 'opacity-100 hover:bg-black/50'}`}
                title="第一页"
              >
                ‹
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); changePage(1); }}
                className={`absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/30 text-white font-extrabold flex items-center justify-center z-30 transition-opacity duration-200 ${currentPage === 1 ? 'opacity-0 pointer-events-none' : 'opacity-100 hover:bg-black/50'}`}
                title="第二页"
              >
                ›
              </button>

              {/* Slider track container */}
              <div 
                className="flex w-[200%] h-[230px] transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${currentPage * 50}%)` }}
              >
                {/* —— PAGE 1 —— */}
                <div className="w-1/2 h-full grid grid-cols-4 gap-y-6 gap-x-2 items-start justify-items-center px-1">
                  
                  {/* APP 1: 安声守护 (Opens local app) */}
                  <div 
                    onClick={(e) => { e.stopPropagation(); onOpenApp(); }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer active:scale-90 transition group relative"
                  >
                    <div className="w-13 h-13 bg-white rounded-2xl flex items-center justify-center shadow-lg border border-white/40 relative overflow-visible">
                      <img
                        src="/brand/ansheng-app-icon.png"
                        alt=""
                        className="w-full h-full object-cover rounded-2xl"
                      />
                      <span className="absolute -top-1 -right-1 w-4.5 h-4.5 bg-rose-500 rounded-full text-[9px] font-black text-white flex items-center justify-center shadow-sm">
                        1
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-white text-center tracking-tight drop-shadow-md">
                      安声守护
                    </span>
                  </div>

                  {/* APP 2: 微信 */}
                  <div 
                    onClick={(e) => { e.stopPropagation(); changeSubApp('wechat'); }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer active:scale-90 transition"
                  >
                    <div className="w-13 h-13 bg-[#07c160] text-white rounded-2xl flex items-center justify-center shadow-md border border-white/5 relative">
                      <MessageSquare className="w-6.5 h-6.5 text-white" />
                      <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" />
                    </div>
                    <span className="text-[11px] font-semibold text-white text-center tracking-tight drop-shadow-md">
                      微信
                    </span>
                  </div>

                  {/* APP 3: 系统设置 */}
                  <div 
                    onClick={(e) => { e.stopPropagation(); changeSubApp('settings'); }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer active:scale-90 transition"
                  >
                    <div className="w-13 h-13 bg-[#7e858c] text-white rounded-2xl flex items-center justify-center shadow-md border border-white/5">
                      <SettingsIcon className="w-6.5 h-6.5 text-white" />
                    </div>
                    <span className="text-[11px] font-semibold text-white text-center tracking-tight drop-shadow-md">
                      设置
                    </span>
                  </div>

                  {/* APP 4: 相机 */}
                  <div 
                    onClick={(e) => { e.stopPropagation(); changeSubApp('camera'); }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer active:scale-90 transition"
                  >
                    <div className="w-13 h-13 bg-gradient-to-br from-[#ff5e62] to-[#ff9966] text-white rounded-2xl flex items-center justify-center shadow-md border border-white/5">
                      <Camera className="w-6.5 h-6.5 text-white" />
                    </div>
                    <span className="text-[11px] font-semibold text-white text-center tracking-tight drop-shadow-md">
                      全家福
                    </span>
                  </div>

                  {/* Decors Page 1 */}
                  <div 
                    onClick={(e) => { e.stopPropagation(); alert('听书收音机在演示版中已安全锁屏。请通过「安声守护」查看核心老年护航场景。'); }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer opacity-75 active:scale-90 transition"
                  >
                    <div className="w-13 h-13 bg-blue-500 text-white rounded-2xl flex items-center justify-center shadow-md border border-white/5 text-2xl">
                      📻
                    </div>
                    <span className="text-[11px] font-semibold text-white/80 text-center tracking-tight drop-shadow-md">
                      收音机
                    </span>
                  </div>

                  <div 
                    onClick={(e) => { e.stopPropagation(); alert('读书汇在演示版中已安全锁屏。可使用「安声守护」暖心留言及求助。'); }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer opacity-75 active:scale-90 transition"
                  >
                    <div className="w-13 h-13 bg-amber-600 text-white rounded-2xl flex items-center justify-center shadow-md border border-white/5 text-2xl">
                      📖
                    </div>
                    <span className="text-[11px] font-semibold text-white/80 text-center tracking-tight drop-shadow-md">
                      读书汇
                    </span>
                  </div>

                  <div 
                    onClick={(e) => { e.stopPropagation(); alert('天气助理在演示版中已安全锁屏。安声桌面卡片已实时整合天气日程播报！'); }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer opacity-75 active:scale-90 transition"
                  >
                    <div className="w-13 h-13 bg-teal-600 text-white rounded-2xl flex items-center justify-center shadow-md border border-white/5 text-2xl">
                      🌦️
                    </div>
                    <span className="text-[11px] font-semibold text-white/80 text-center tracking-tight drop-shadow-md">
                      天气助理
                    </span>
                  </div>

                  <div 
                    onClick={(e) => { e.stopPropagation(); alert('随身健康码在演示版中已安全锁屏。请使用「安声守护」一键确认平安。'); }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer opacity-75 active:scale-90 transition"
                  >
                    <div className="w-13 h-13 bg-emerald-600 text-white rounded-2xl flex items-center justify-center shadow-md border border-white/5 text-2xl">
                      🟩
                    </div>
                    <span className="text-[11px] font-semibold text-white/80 text-center tracking-tight drop-shadow-md">
                      健康码
                    </span>
                  </div>

                </div>

                {/* —— PAGE 2 —— */}
                <div className="w-1/2 h-full grid grid-cols-4 gap-y-6 gap-x-2 items-start justify-items-center px-1">
                  
                  {/* APP 1 on page 2: 安声守护 (Also present on page 2 as requested!) */}
                  <div 
                    onClick={(e) => { e.stopPropagation(); onOpenApp(); }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer active:scale-90 transition group relative"
                  >
                    <div className="w-13 h-13 bg-white rounded-2xl flex items-center justify-center shadow-lg border border-white/40 relative overflow-visible">
                      <img
                        src="/brand/ansheng-app-icon.png"
                        alt=""
                        className="w-full h-full object-cover rounded-2xl"
                      />
                      <span className="absolute -top-1 -right-1 w-4.5 h-4.5 bg-rose-500 rounded-full text-[9px] font-black text-white flex items-center justify-center shadow-sm">
                        1
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-white text-center tracking-tight drop-shadow-md">
                      安声守护
                    </span>
                  </div>

                  {/* Decors Page 2 */}
                  <div 
                    onClick={(e) => { e.stopPropagation(); alert('视频及大字卡直播已由小辈通过「安声守护」极速一键同步。请进入安声体验。'); }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer opacity-75 active:scale-90 transition"
                  >
                    <div className="w-13 h-13 bg-red-600 text-white rounded-2xl flex items-center justify-center shadow-md border border-white/5 text-2xl">
                      📺
                    </div>
                    <span className="text-[11px] font-semibold text-white/80 text-center tracking-tight drop-shadow-md">
                      腾讯视频
                    </span>
                  </div>

                  <div 
                    onClick={(e) => { e.stopPropagation(); alert('短视频安全护航由「安声守护」全流程控制。请进入安声进行同屏协作配置。'); }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer opacity-75 active:scale-90 transition"
                  >
                    <div className="w-13 h-13 bg-black text-white rounded-2xl flex items-center justify-center shadow-md border border-white/5 text-2xl">
                      🎵
                    </div>
                    <span className="text-[11px] font-semibold text-white/80 text-center tracking-tight drop-shadow-md">
                      抖音极速
                    </span>
                  </div>

                  <div 
                    onClick={(e) => { e.stopPropagation(); alert('为了老人出行安全，实时轨迹守护由大强在「安声守护」看护中心直连呈现。'); }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer opacity-75 active:scale-90 transition"
                  >
                    <div className="w-13 h-13 bg-blue-600 text-white rounded-2xl flex items-center justify-center shadow-md border border-white/5 text-2xl">
                      🗺️
                    </div>
                    <span className="text-[11px] font-semibold text-white/80 text-center tracking-tight drop-shadow-md">
                      百度地图
                    </span>
                  </div>

                  <div 
                    onClick={(e) => { e.stopPropagation(); alert('极速计算器在当前模式下暂不开放，请先进入安声应用。'); }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer opacity-75 active:scale-90 transition"
                  >
                    <div className="w-13 h-13 bg-orange-500 text-white rounded-2xl flex items-center justify-center shadow-md border border-white/5 text-2xl">
                      🧮
                    </div>
                    <span className="text-[11px] font-semibold text-white/80 text-center tracking-tight drop-shadow-md">
                      计算器
                    </span>
                  </div>

                  <div 
                    onClick={(e) => { e.stopPropagation(); alert('日历行程已托管在「安声守护」大字播报系统内。可以极速开启日历播报！'); }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer opacity-75 active:scale-90 transition"
                  >
                    <div className="w-13 h-13 bg-rose-500 text-white rounded-2xl flex items-center justify-center shadow-md border border-white/5 text-2xl">
                      📅
                    </div>
                    <span className="text-[11px] font-semibold text-white/80 text-center tracking-tight drop-shadow-md">
                      万年历
                    </span>
                  </div>

                  <div 
                    onClick={(e) => { e.stopPropagation(); alert('点歌和连麦活动已整合，可在「安声守护」开启娱乐共享护航。'); }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer opacity-75 active:scale-90 transition"
                  >
                    <div className="w-13 h-13 bg-red-500 text-white rounded-2xl flex items-center justify-center shadow-md border border-white/5 text-2xl">
                      🎤
                    </div>
                    <span className="text-[11px] font-semibold text-white/80 text-center tracking-tight drop-shadow-md">
                      全民K歌
                    </span>
                  </div>

                  <div 
                    onClick={(e) => { e.stopPropagation(); alert('系统正在安声环境的安全拦截护航中，本项不需要手动清理。'); }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer opacity-75 active:scale-90 transition"
                  >
                    <div className="w-13 h-13 bg-cyan-600 text-white rounded-2xl flex items-center justify-center shadow-md border border-white/5 text-2xl">
                      🛡️
                    </div>
                    <span className="text-[11px] font-semibold text-white/80 text-center tracking-tight drop-shadow-md">
                      手机管家
                    </span>
                  </div>

                </div>

              </div>
            </div>

            {/* Pagination pager dots indicator block */}
            <div className="flex justify-center items-center gap-2 mt-2.5 mb-2 select-none z-30">
              <button 
                onClick={(e) => { e.stopPropagation(); changePage(0); }}
                className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${currentPage === 0 ? 'bg-amber-100 w-3.5' : 'bg-white/35'}`}
              />
              <button 
                onClick={(e) => { e.stopPropagation(); changePage(1); }}
                className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${currentPage === 1 ? 'bg-amber-100 w-3.5' : 'bg-white/35'}`}
              />
            </div>

            {/* Bottom Dock favorites app shelf */}
            <div className="h-16 bg-white/10 backdrop-blur-lg border border-white/10 rounded-2xl flex justify-around items-center px-4 gap-4 shadow-lg shrink-0 mt-auto z-20">
              {/* Phone App icon */}
              <button 
                onClick={() => alert('已呼叫苏珊（大女儿，亲情直连电话：13987654321）')}
                className="w-11 h-11 bg-emerald-500 hover:bg-emerald-600 rounded-xl flex items-center justify-center text-white active:scale-90 transition shadow-md"
              >
                <PhoneCall className="w-5 h-5" />
              </button>

              {/* AnSheng core launcher duplicate */}
              <button 
                onClick={onOpenApp}
                className="w-11.5 h-11.5 bg-white rounded-xl flex items-center justify-center active:scale-90 transition shadow-md overflow-hidden border border-white/40"
              >
                <img
                  src="/brand/ansheng-app-icon.png"
                  alt="打开安声守护"
                  className="w-full h-full object-cover rounded-xl"
                />
              </button>

              {/* Chat duplicate */}
              <button 
                onClick={() => changeSubApp('wechat')}
                className="w-11 h-11 bg-[#07c160] hover:bg-[#06ae56] rounded-xl flex items-center justify-center text-white active:scale-90 transition shadow-md"
              >
                <MessageSquare className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Absolute virtual gesture line at the very bottom (Home Bar) */}
      <div 
        onClick={() => {
          changeSubApp('none');
          // If we click the Home Bar while in any Launcher app, it returns to launcher.
          // If we are in the main and onOpenApp is defined, the parent is the app, but here we can just reset detail screens
        }}
        className="absolute bottom-2.5 left-1/2 -translate-x-1/2 w-32 h-1.5 bg-white/70 hover:bg-white rounded-full z-50 cursor-pointer active:scale-105 transition-all"
        title="返回手机主屏幕 Launcher"
      />
    </div>
  );
}
