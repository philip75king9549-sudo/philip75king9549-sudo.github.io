import React, { useEffect, useRef, useState } from 'react';
import { 
  Bell, Heart, ShieldAlert, Clock, MapPin, CheckCircle, Smartphone, 
  Send, AlertTriangle, LogOut, PlusCircle, Mic, RefreshCw, ChevronLeft, 
  ChevronRight, User, Settings, Info, Share2, Phone, Volume2, Shield, 
  Lock, MessageSquare, BookOpen, Activity, Play, Video, Search, HelpCircle,
  Tv, Eye, Camera, Trash2, X, Pencil, KeyRound, Users
} from 'lucide-react';
import {
  StatusLog,
  User as AppUser,
  HealthTask,
  AssistanceRequest,
  ElderUiState,
  ViewportScrollState
} from '../types';
import { DbHelper } from '../lib/db';
import {
  DEMO_CHILD_AVATAR,
  DEMO_CHILD_NAME,
  DEMO_CHILD_PARENT_REMARK,
  DEMO_CHILD_PHONE,
} from '../lib/demoIdentity';
import PhoneViewport from './PhoneViewport';
import SimulatedHomeScreen from './SimulatedHomeScreen';
import ElderHome from './ElderHome';
import ReportSafe from './ReportSafe';
import SafeSuccess from './SafeSuccess';
import DiscomfortReport from './DiscomfortReport';
import SayPhrase from './SayPhrase';
import ContactsList from './ContactsList';
import AddFamilyMember from './AddFamilyMember';
import DailyHealth from './DailyHealth';
import PeaceRecords from './PeaceRecords';
import SosScreen from './SosScreen';
import ElderAccountSettings from './ElderAccountSettings';

interface ChildPortalProps {
  user: AppUser;
  onLogout: () => void;
  onUserUpdate?: (user: AppUser) => void;
  elderProfile?: AppUser;
  elderStep?: string;
  onChangeElderStep?: (step: string) => void;
  elderFontSize?: number;
  onChangeElderFontSize?: (f: number) => void;
  activeAssistRequest?: AssistanceRequest | null;
  elderScrollState?: ViewportScrollState | null;
  elderUiState?: ElderUiState | null;
  onChildHomePress?: (callback: () => void) => void;
  onLaserPointerTrigger?: (x: number, y: number) => void;
  onVoiceGuideTrigger?: (text: string) => void;
}

export default function ChildPortal({ 
  user, 
  onLogout,
  onUserUpdate,
  elderProfile,
  elderStep = 'elder-home',
  onChangeElderStep,
  elderFontSize = 2,
  onChangeElderFontSize,
  activeAssistRequest,
  elderScrollState,
  elderUiState,
  onChildHomePress,
  onLaserPointerTrigger,
  onVoiceGuideTrigger
}: ChildPortalProps) {
  const [logs, setLogs] = useState<StatusLog[]>([]);
  const [activeAssists, setActiveAssists] = useState<AssistanceRequest[]>([]);
  const [parentTasks, setParentTasks] = useState<HealthTask[]>([]);
  const [targetParentUid] = useState<string>('elder_sim_uid'); // Simulates elder
  const savedElderProfile = (() => {
    try {
      return JSON.parse(localStorage.getItem('ansheng_demo_elder_profile') || 'null') as AppUser | null;
    } catch {
      return null;
    }
  })();
  const targetParentName = elderProfile?.name || savedElderProfile?.name || '张贵生';
  const [targetParentRemark, setTargetParentRemark] = useState(
    () => {
      const savedRemark = localStorage.getItem('ansheng_elder_remark_elder_sim_uid');
      return !savedRemark || savedRemark === '爷爷' || savedRemark === '妈妈'
        ? DEMO_CHILD_PARENT_REMARK
        : savedRemark;
    }
  );
  const [draftParentRemark, setDraftParentRemark] = useState(targetParentRemark);
  const [isEditingParentRemark, setIsEditingParentRemark] = useState(false);
  const targetParentLabel = targetParentRemark;
  const targetParentAvatar = elderProfile?.avatar || savedElderProfile?.avatar || 'https://lh3.googleusercontent.com/aida-public/AB6AXuDZ6haFiXZPhtxz5xt8NZ8ta_6KXXbFAZHF5w5E5V9UADjO_FRW3SWBRMTWXmE0JXfjbad-dFwW9SAav0mlNTLhjei7JtjTCuGrLLsHxSrwnZLi0lUhtihdxm8JUjySF4RwajjGLlCqusqH8EyXyrm7CLCpwMg5CnqOqX0wbuxORB2ff1vtfaIOYo9cvbSEAJrukaDtCX1EJuprs3wA6yz_exs-0Y7CLYcLp0asEtds1hjiHavQvgT8n5PUHAtFYdZDPdtqFP1Ju75d1OA';

  // Dynamic View Routing state
  type ChildView = 
    | 'home' 
    | 'me' 
    | 'peace-records' 
    | 'screen-sharing' 
    | 'health-reminders' 
    | 'latest-messages' 
    | 'device-management' 
    | 'notification-settings' 
    | 'privacy-security' 
    | 'settings'
    | 'add-family'
    | 'help-feedback'
    | 'launcher';

  const [view, setView] = useState<ChildView>('home');
  const [bottomTab, setBottomTab] = useState<'home' | 'me'>('home');
  const [childName, setChildName] = useState(
    () => DEMO_CHILD_NAME
  );
  const [childPhone, setChildPhone] = useState(
    () => DEMO_CHILD_PHONE
  );
  const [draftChildName, setDraftChildName] = useState(childName);
  const [draftChildPhone, setDraftChildPhone] = useState(childPhone);
  const [childAvatar, setChildAvatar] = useState(
    () => DEMO_CHILD_AVATAR
  );
  const childAvatarInputRef = useRef<HTMLInputElement>(null);
  const [childLoginProtection, setChildLoginProtection] = useState(
    () => localStorage.getItem('ansheng_child_login_protection') !== 'false'
  );

  // Input States for New Health Tasks
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubtitle, setTaskSubtitle] = useState('');
  const [taskTime, setTaskTime] = useState('12:30');

  // Input states for latest chats / reply voice message
  const [replyText, setReplyText] = useState('');
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [incomingElderMessage, setIncomingElderMessage] = useState<StatusLog | null>(null);
  const [incomingSafeLog, setIncomingSafeLog] = useState<StatusLog | null>(null);
  const [incomingSosAlert, setIncomingSosAlert] = useState<StatusLog | null>(null);
  const [incomingSosResolved, setIncomingSosResolved] = useState<StatusLog | null>(null);
  const [incomingHealthCompletion, setIncomingHealthCompletion] = useState<StatusLog | null>(null);
  const [readMessageIds, setReadMessageIds] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem('ansheng_child_read_message_ids') || '[]'));
    } catch {
      return new Set();
    }
  });
  const seenElderMessageIdsRef = useRef(new Set<string>());
  const seenSafeLogIdsRef = useRef(new Set<string>());
  const seenSosLogIdsRef = useRef(new Set<string>());
  const seenSosResolvedIdsRef = useRef(new Set<string>());
  const seenHealthCompletionIdsRef = useRef(new Set<string>());
  const messageListenerStartedAtRef = useRef(Date.now());
  const safeListenerStartedAtRef = useRef(Date.now());
  const sosListenerStartedAtRef = useRef(Date.now());
  const sosResolvedListenerStartedAtRef = useRef(Date.now());
  const healthCompletionListenerStartedAtRef = useRef(Date.now());

  // Settings Toggles
  const [sosAlertEnabled, setSosAlertEnabled] = useState(
    () => localStorage.getItem('ansheng_guardian_sos_alert') !== 'false'
  );
  const [healthAlertEnabled, setHealthAlertEnabled] = useState(
    () => localStorage.getItem('ansheng_guardian_health_sync') !== 'false'
  );
  const [safeCheckEnabled, setSafeCheckEnabled] = useState(
    () => localStorage.getItem('ansheng_guardian_geofence') !== 'false'
  );
  const [systemUpdateEnabled, setSystemUpdateEnabled] = useState(false);

  // Add Family Form State
  const [addPhone, setAddPhone] = useState('');
  const [relationshipType, setRelationshipType] = useState('母亲');
  const [showAddFamilyInline, setShowAddFamilyInline] = useState(false);

  // MVP Screen Collaboration states
  const [activeTool, setActiveTool] = useState<'circle' | 'arrow'>('circle');

  useEffect(() => {
    // Stream real-time parent updates (logs and active assist screen-sharing triggers)
    const unsub = DbHelper.getEldersUpdates(user.uid, (data) => {
      setLogs(data.logs);
      setActiveAssists(data.activeAssists);
    });

    // Stream the health reminders for target elder
    const unsubTasks = DbHelper.getHealthTasks(targetParentUid, (data) => {
      setParentTasks(data);
    });

    return () => {
      unsub();
      unsubTasks();
    };
  }, [user.uid, targetParentUid]);

  useEffect(() => {
    const elderMessages = logs
      .filter((log) =>
        log.type === 'voice' &&
        (
          log.senderRole === 'elder' ||
          log.details.includes('快捷问候') ||
          log.details.includes('语音消息')
        )
      )
      .sort(
        (a, b) =>
          DbHelper.getTimestampValue(b.timestamp) -
          DbHelper.getTimestampValue(a.timestamp)
      );

    const newMessage = elderMessages.find((message) => {
      const timestamp = DbHelper.getTimestampValue(message.timestamp);
      return (
        !seenElderMessageIdsRef.current.has(message.id) &&
        timestamp >= messageListenerStartedAtRef.current - 1000
      );
    });

    elderMessages.forEach((message) => {
      seenElderMessageIdsRef.current.add(message.id);
    });

    if (newMessage && view !== 'latest-messages') {
      setIncomingElderMessage(newMessage);
    }
  }, [logs, view]);

  useEffect(() => {
    if (!incomingElderMessage) return;
    const timer = window.setTimeout(() => setIncomingElderMessage(null), 9000);
    return () => window.clearTimeout(timer);
  }, [incomingElderMessage]);

  useEffect(() => {
    const safeLogs = logs
      .filter((log) =>
        log.type === 'safe' &&
        log.senderRole === 'elder' &&
        log.eventCode !== 'sos_resolved'
      )
      .sort(
        (a, b) =>
          DbHelper.getTimestampValue(b.timestamp) -
          DbHelper.getTimestampValue(a.timestamp)
      );

    const newSafeLog = safeLogs.find((log) => {
      const timestamp = DbHelper.getTimestampValue(log.timestamp);
      return (
        !seenSafeLogIdsRef.current.has(log.id) &&
        timestamp >= safeListenerStartedAtRef.current - 1000
      );
    });

    safeLogs.forEach((log) => seenSafeLogIdsRef.current.add(log.id));

    if (newSafeLog) {
      setIncomingSafeLog(newSafeLog);
    }
  }, [logs]);

  useEffect(() => {
    if (!incomingSafeLog) return;
    const timer = window.setTimeout(() => setIncomingSafeLog(null), 9000);
    return () => window.clearTimeout(timer);
  }, [incomingSafeLog]);

  useEffect(() => {
    const sosLogs = logs
      .filter((log) =>
        log.type === 'sos' &&
        (log.senderRole === 'elder' || log.uid === targetParentUid)
      )
      .sort(
        (a, b) =>
          DbHelper.getTimestampValue(b.timestamp) -
          DbHelper.getTimestampValue(a.timestamp)
      );

    const newSosLog = sosLogs.find((log) => {
      const timestamp = DbHelper.getTimestampValue(log.timestamp);
      return (
        !seenSosLogIdsRef.current.has(log.id) &&
        timestamp >= sosListenerStartedAtRef.current - 1000
      );
    });

    sosLogs.forEach((log) => seenSosLogIdsRef.current.add(log.id));

    if (newSosLog && sosAlertEnabled) {
      setIncomingSosAlert(newSosLog);
      setIncomingSafeLog(null);
      setIncomingElderMessage(null);
    }
  }, [logs, sosAlertEnabled, targetParentUid]);

  useEffect(() => {
    const resolvedLogs = logs
      .filter((log) =>
        log.type === 'safe' &&
        (
          log.eventCode === 'sos_resolved' ||
          log.details.includes('SOS 紧急求助已解除')
        )
      )
      .sort(
        (a, b) =>
          DbHelper.getTimestampValue(b.timestamp) -
          DbHelper.getTimestampValue(a.timestamp)
      );

    const newResolvedLog = resolvedLogs.find((log) => {
      const timestamp = DbHelper.getTimestampValue(log.timestamp);
      return (
        !seenSosResolvedIdsRef.current.has(log.id) &&
        timestamp >= sosResolvedListenerStartedAtRef.current - 1000
      );
    });

    resolvedLogs.forEach((log) => seenSosResolvedIdsRef.current.add(log.id));

    if (newResolvedLog) {
      setIncomingSosAlert(null);
      setIncomingSafeLog(null);
      setIncomingElderMessage(null);
      setIncomingSosResolved(newResolvedLog);
    }
  }, [logs]);

  useEffect(() => {
    if (!incomingSosAlert) return;

    let audioContext: AudioContext | null = null;
    let alarmTimer: number | null = null;

    const playAlarmTone = () => {
      try {
        audioContext ||= new AudioContext();
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(880, audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(660, audioContext.currentTime + 0.35);
        gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.18, audioContext.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.42);
        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.45);
      } catch {
        // Some browsers block programmatic audio; the visual alert remains active.
      }
      navigator.vibrate?.([300, 120, 300, 120, 500]);
    };

    playAlarmTone();
    alarmTimer = window.setInterval(playAlarmTone, 1300);

    return () => {
      if (alarmTimer !== null) window.clearInterval(alarmTimer);
      navigator.vibrate?.(0);
      void audioContext?.close();
    };
  }, [incomingSosAlert]);

  useEffect(() => {
    const completedLogs = logs
      .filter((log) =>
        log.type === 'health' &&
        log.eventCode === 'health_task_completed' &&
        log.senderRole === 'elder'
      )
      .sort(
        (a, b) =>
          DbHelper.getTimestampValue(b.timestamp) -
          DbHelper.getTimestampValue(a.timestamp)
      );

    const newCompletion = completedLogs.find((log) => {
      const timestamp = DbHelper.getTimestampValue(log.timestamp);
      return (
        !seenHealthCompletionIdsRef.current.has(log.id) &&
        timestamp >= healthCompletionListenerStartedAtRef.current - 1000
      );
    });

    completedLogs.forEach((log) => seenHealthCompletionIdsRef.current.add(log.id));

    if (newCompletion) {
      setIncomingHealthCompletion(newCompletion);
    }
  }, [logs]);

  useEffect(() => {
    if (!incomingHealthCompletion) return;
    const timer = window.setTimeout(() => setIncomingHealthCompletion(null), 9000);
    return () => window.clearTimeout(timer);
  }, [incomingHealthCompletion]);

  useEffect(() => {
    localStorage.setItem('ansheng_guardian_sos_alert', String(sosAlertEnabled));
    localStorage.setItem('ansheng_guardian_health_sync', String(healthAlertEnabled));
    localStorage.setItem('ansheng_guardian_geofence', String(safeCheckEnabled));
  }, [sosAlertEnabled, healthAlertEnabled, safeCheckEnabled]);

  // Register physical Home line gesture listener of physical simulator frame
  useEffect(() => {
    if (onChildHomePress) {
      onChildHomePress(() => {
        setView('launcher');
      });
    }
  }, [onChildHomePress]);

  // Handle adding new reminder
  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) {
      alert('请输入提醒标题（例如：吃降压药）');
      return;
    }

    try {
      const today = new Date();
      const dateStr = `${today.getMonth() + 1}月${today.getDate()}日`;
      
      await DbHelper.addHealthTask({
        uid: targetParentUid,
        title: taskTitle.trim(),
        subtitle: taskSubtitle.trim() || '日常提醒',
        time: taskTime,
        completed: false,
        reminderBy: user.name,
        dateString: dateStr
      });

      // Synchronize in Status Logs too
      await DbHelper.addStatusLog({
        uid: targetParentUid,
        date: '今天',
        time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
        type: 'health',
        emoji: '📝',
        details: `${user.name}为您创建了健康提醒：${taskTitle.trim()}（${taskTime}）`,
        sentTo: 'all',
        senderUid: user.uid,
        senderName: user.name,
        senderRole: 'child',
        messageText: taskTitle.trim(),
        eventCode: 'health_task_created'
      });

      alert(`日常习惯提醒 “${taskTitle}” 已实时同步至长辈首页打卡清单！`);
      setTaskTitle('');
      setTaskSubtitle('');
    } catch (err) {
      console.error(err);
    }
  };

  // Toggle tasks completed
  const handleToggleTask = async (task: HealthTask) => {
    const nextCompleted = !task.completed;
    await DbHelper.toggleTask(task.id, targetParentUid, nextCompleted);
  };

  // Screen Share trigger call
  const handleRequestScreenShare = async () => {
    try {
      await DbHelper.requestAssistance(targetParentUid, targetParentName, user.uid, user.name, 'child');
      alert('已成功向长辈发送“屏幕协作”求助申请！请在长辈同意后开启画面连线。');
    } catch (err) {
      alert('屏幕协作已发起呼叫！正在等待长辈响应同意接口。');
    }
  };

  // Chat message send handler
  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;
    try {
      await DbHelper.addStatusLog({
        uid: targetParentUid,
        date: '今天',
        time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
        type: 'voice',
        emoji: '💬',
        details: `${user.name} 给长辈留言："${text}"`,
        sentTo: 'all',
        senderUid: user.uid,
        senderName: user.name,
        senderRole: 'child',
        messageText: text.trim(),
        messageKind: 'text'
      });
      setReplyText('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearChatHistory = async () => {
    const confirmed = window.confirm('确定清空双方的温馨留言记录吗？平安、健康和 SOS 记录不会被删除。');
    if (!confirmed) return;

    await DbHelper.clearChatLogs(targetParentUid);
    setPlayingVoiceId(null);
    setIncomingElderMessage(null);
    setReadMessageIds(new Set());
    localStorage.removeItem('ansheng_child_read_message_ids');
  };

  // Accept assist requests
  const handleAcceptScreenShare = async (assistId: string) => {
    await DbHelper.updateAssistanceStatus(assistId, 'active');
    setView('screen-sharing');
    alert('已成功接通长辈大屏！开启实时视频语音交互辅助...点击屏幕即可代其指点。');
  };

  const handleDisconnectScreenShare = async (assistId: string) => {
    await DbHelper.updateAssistanceStatus(assistId, 'resolved');
    alert('已安全断开远程桌面代操作控制通道。');
  };

  const handleSendFamilyInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addPhone.trim() || addPhone.length < 11) {
      alert('请输入正确的11位家人手机号码');
      return;
    }
    alert(`邀请邀请码已通过短信极速发送至：${addPhone}！邀请绑定关系：[${relationshipType}]`);
    setView('me');
  };

  const handleSaveParentRemark = () => {
    const nextRemark = draftParentRemark.trim();
    if (!nextRemark) {
      alert('请输入家人备注，例如“爷爷”“爸爸”或“外公”。');
      return;
    }
    setTargetParentRemark(nextRemark);
    localStorage.setItem('ansheng_elder_remark_elder_sim_uid', nextRemark);
    setIsEditingParentRemark(false);
  };

  const handleSaveChildAccount = async () => {
    if (!draftChildName.trim()) {
      alert('请输入姓名');
      return;
    }
    if (!/^1\d{10}$/.test(draftChildPhone.replace(/\s+/g, ''))) {
      alert('请输入正确的 11 位手机号码');
      return;
    }
    const nextName = draftChildName.trim();
    const nextPhone = draftChildPhone.replace(/\s+/g, '');
    setChildName(nextName);
    setChildPhone(nextPhone);
    localStorage.setItem('ansheng_child_profile_name', nextName);
    localStorage.setItem('ansheng_child_profile_phone', nextPhone);
    localStorage.setItem('ansheng_child_login_protection', String(childLoginProtection));
    const nextUser: AppUser = {
      uid: user.uid,
      name: nextName,
      phone: nextPhone,
      role: 'child',
      avatar: childAvatar
    };
    localStorage.setItem('ansheng_child_profile_avatar', childAvatar);
    await DbHelper.saveUser(nextUser);
    onUserUpdate?.(nextUser);
    alert('子女端账号设置已保存');
  };

  const completedCount = parentTasks.filter(t => t.completed).length;
  const messageLogs = logs.filter((log) => log.type === 'voice');
  const elderMessageLogs = messageLogs.filter((log) =>
    log.senderRole === 'elder' ||
    (
      log.senderRole !== 'child' &&
      (
        log.details.includes('快捷问候') ||
        log.details.includes('语音消息')
      )
    )
  );
  const unreadMessageCount = elderMessageLogs.filter((log) => !readMessageIds.has(log.id)).length;
  const chatCount = messageLogs.length;
  const currentAssist = activeAssists[0];
  const todaySafeLog = logs.find((log) => {
    if (log.type !== 'safe') return false;
    const timestamp = DbHelper.getTimestampValue(log.timestamp);
    return new Date(timestamp).toDateString() === new Date().toDateString();
  });

  useEffect(() => {
    if (view !== 'latest-messages') return;

    const nextIds = new Set(readMessageIds);
    elderMessageLogs.forEach((log) => nextIds.add(log.id));
    if (nextIds.size === readMessageIds.size) return;

    setReadMessageIds(nextIds);
    localStorage.setItem('ansheng_child_read_message_ids', JSON.stringify(Array.from(nextIds)));
    setIncomingElderMessage(null);
  }, [view, elderMessageLogs, readMessageIds]);

  return (
    <div className="h-full w-full bg-gradient-to-b from-gray-50 to-gray-100 flex flex-col font-sans text-gray-800 select-none min-h-0">
      
      {/* Mobile-centric View Wrapper Frame */}
      <div className="w-full max-w-[430px] mx-auto bg-gradient-to-b from-[#f3faf7] via-[#fafdfc] to-[#f4f7f5] shadow-2xl h-full flex flex-col relative overflow-hidden pb-[76px] border-x border-gray-100/50 min-h-0">
        
        {/* Glow Spheres subtle ambient effects */}
        <div className="absolute top-[-5%] left-[-10%] w-72 h-72 bg-emerald-500/[0.04] rounded-full filter blur-3xl pointer-events-none" />
        <div className="absolute top-[35%] right-[-15%] w-80 h-80 bg-teal-500/[0.04] rounded-full filter blur-3xl pointer-events-none" />
        <div className="absolute bottom-[5%] left-[20%] w-60 h-60 bg-amber-500/[0.03] rounded-full filter blur-3xl pointer-events-none" />

        {/* -------------------- VIEW 0: LAUNCHER HOME SCREEN -------------------- */}
        {view === 'launcher' && (
          <div className="absolute inset-0 z-50 flex flex-col h-full bg-[#f8fafc] overflow-hidden">
            <SimulatedHomeScreen
              role="child"
              onOpenApp={() => setView('home')}
              user={user}
            />
          </div>
        )}

        {/* -------------------- VIEW 1: HOME PAGE -------------------- */}
        {view === 'home' && (
          <div className="flex-1 flex flex-col animate-fade-in min-h-0">
            {/* Elegant Fixed Header */}
            <header className="flex justify-between items-center px-5 h-20 bg-white/70 backdrop-blur-lg sticky top-0 z-30 border-b border-emerald-950/[0.02] shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-white p-0.5 flex items-center justify-center shadow-md shadow-emerald-900/10 border border-emerald-950/5 overflow-hidden">
                  <img
                    src="/brand/ansheng-app-icon.png"
                    alt=""
                    className="w-full h-full object-cover rounded-[0.65rem]"
                  />
                </div>
                <div>
                  <h1 className="text-[17px] font-extrabold text-[#004d49] tracking-tight">安声守护</h1>
                  <p className="text-[10px] text-emerald-700/80 font-bold tracking-wide">AI-Powered Guardian</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setView('settings')}
                  className="w-10 h-10 flex items-center justify-center text-gray-650 hover:bg-emerald-50 rounded-full transition active:scale-95"
                  title="设置"
                  aria-label="设置"
                >
                  <Settings className="w-5 h-5 text-emerald-900" />
                </button>
                <button 
                  onClick={() => setView('latest-messages')}
                  className="w-10 h-10 flex items-center justify-center text-gray-650 hover:bg-emerald-50 rounded-full transition relative shrink-0 active:scale-95"
                  title="未读消息"
                >
                  <Bell className="w-5 h-5 text-emerald-900" />
                  {unreadMessageCount > 0 && (
                    <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white animate-pulse" />
                  )}
                </button>
              </div>
            </header>

            {/* Dashboard Container scrollable content */}
            <main className="flex-1 overflow-y-auto px-5 pt-4 pb-6 space-y-4 no-scrollbar">
              
              {/* Active assist request modal alert top container */}
              {currentAssist && (
                <div className="bg-gradient-to-r from-rose-50 to-amber-50 border border-rose-200/60 rounded-3xl p-4.5 shadow-md shadow-rose-950/5 space-y-3.5">
                  <div className="flex gap-3">
                    <div className="w-11 h-11 bg-rose-500 text-white rounded-2xl flex items-center justify-center shrink-0 shadow-sm">
                      <Smartphone className="w-5.5 h-5.5 animate-bounce" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-block w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                        <h2 className="text-sm font-extrabold text-rose-950">
                          {currentAssist.status === 'active'
                            ? '屏幕协助正在进行'
                            : currentAssist.initiatedBy === 'child'
                              ? `等待${targetParentLabel}同意协助`
                              : `${targetParentLabel}发起屏幕求助申请`}
                        </h2>
                      </div>
                      <p className="text-xs text-rose-800 leading-snug mt-1 font-medium">
                        {currentAssist.status === 'active'
                          ? `您与${targetParentLabel}的屏幕协助已接通，可进入协同页面继续操作。`
                          : currentAssist.initiatedBy === 'child'
                            ? `协助申请已发送，正在等待${targetParentLabel}在老人端确认。`
                            : `${targetParentLabel}正请求您的协助：查找微信通讯录或辅助设置，请接通屏幕连线协助他。`}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2.5">
                    {currentAssist.status === 'calling' && currentAssist.initiatedBy !== 'child' ? (
                      <button 
                        onClick={() => handleAcceptScreenShare(currentAssist.id)}
                        className="flex-1 h-10 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-bold active:scale-95 shadow-sm shadow-rose-600/10 transition-all"
                      >
                        接通屏幕控制
                      </button>
                    ) : currentAssist.status === 'active' ? (
                      <button 
                        onClick={() => setView('screen-sharing')}
                        className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold text-center flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-600/10 transition-all cursor-pointer"
                      >
                        <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                        远程共享协助中
                      </button>
                    ) : (
                      <div className="flex-1 h-10 bg-amber-100 text-amber-800 rounded-xl text-xs font-bold flex items-center justify-center">
                        等待长辈确认
                      </div>
                    )}
                    <button 
                      onClick={() => handleDisconnectScreenShare(currentAssist.id)}
                      className="px-4.5 bg-white border border-gray-200 text-gray-700 font-bold rounded-xl text-xs hover:bg-gray-50 transition active:scale-95"
                    >
                      断开
                    </button>
                  </div>
                </div>
              )}

              {/* Redesigned Premium Profile & Home Live Location Mini-Map Cards */}
              <section className="bg-white rounded-3xl p-5 shadow-[0_6px_24px_rgba(0,106,101,0.015)] border border-emerald-950/[0.02] space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full overflow-hidden shrink-0 border-2 border-emerald-500/20 p-0.5 bg-white shadow-sm">
                    <img 
                      alt={`${targetParentName}头像`}
                      className="w-full h-full object-cover rounded-full" 
                      src={targetParentAvatar}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-[14px] font-extrabold text-gray-900 truncate">
                        {targetParentName}（{targetParentRemark}）
                      </h2>
                      <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 bg-emerald-50 text-emerald-700 text-[9px] font-bold rounded-full border border-emerald-100/50">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                        在线
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <p className="text-[10px] text-gray-500 flex items-center gap-1 font-medium min-w-0">
                        <span className="truncate">{todaySafeLog
                        ? `今日已报平安 · ${todaySafeLog.time}`
                        : '今日尚未报平安'}</span>
                      </p>
                      <div className="shrink-0 flex items-center gap-1.5">
                        <span className="text-[9px] font-bold text-gray-400">电量 89%</span>
                        <span className="px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded text-[8px] font-bold border border-amber-100">未充电</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Simulated Location Mini-Map view */}
                <div className="h-28 bg-[#eef5f2] rounded-2xl relative overflow-hidden border border-emerald-500/10">
                  {/* Mock map pattern */}
                  <div className="absolute inset-0 bg-[radial-gradient(#ccdcd4_1.5px,transparent_1.5px)] [background-size:16px_16px] opacity-70" />
                  <div className="absolute top-1/2 left-1/3 w-28 h-0.5 bg-emerald-300/40 rotate-45" />
                  <div className="absolute top-1/4 left-1/2 w-20 h-0.5 bg-emerald-300/40 -rotate-12" />
                  
                  {/* Home and safe area bubble indicator */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                    <div className="absolute w-12 h-12 rounded-full bg-emerald-500/10 border-2 border-emerald-500/20 animate-ping pointer-events-none" />
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 shadow-md flex items-center justify-center text-white relative z-10 border border-white">
                      <MapPin className="w-4.5 h-4.5" />
                    </div>
                    <span className="mt-1 px-2.5 py-0.5 bg-emerald-900 text-white rounded-full text-[9px] font-bold shadow-sm relative z-10">
                      北京市朝阳区 · 家中
                    </span>
                  </div>

                  {/* Top-right map details tag */}
                  <div className="absolute top-2.5 right-2.5 bg-white/90 backdrop-blur-md px-2 py-1 rounded-lg text-[9px] font-bold text-emerald-900 border border-emerald-100 flex items-center gap-1 shadow-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    安全围栏范围内
                  </div>
                </div>
              </section>

              {/* Status Report Stats Grid (Redesigned Bento layout) */}
              <section className="grid grid-cols-2 gap-3.5">
                
                {/* 1. Checkin status card */}
                <div className="bg-white rounded-3xl p-4.5 border border-emerald-950/[0.015] shadow-[0_4px_20px_rgba(0,106,101,0.01)] flex flex-col justify-between h-32 hover:border-[#006a65]/10 transition-all">
                  <div className="flex justify-between items-start">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-[#006a65] flex items-center justify-center">
                      <CheckCircle className="w-5.5 h-5.5" />
                    </div>
                    <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50/70 border border-emerald-100/50 px-2 py-0.5 rounded-full">
                      最新结果
                    </span>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-gray-400 block">今日报平安</span>
                    <span className="text-[15px] font-extrabold text-gray-950 mt-1 block">
                      {todaySafeLog?.time || '--:--'}
                    </span>
                  </div>
                </div>

                {/* 2. Health checklists count status card */}
                <div 
                  onClick={() => setView('health-reminders')}
                  className="bg-white rounded-3xl p-4.5 border border-emerald-950/[0.015] shadow-[0_4px_20px_rgba(0,106,101,0.01)] flex flex-col justify-between h-32 hover:border-orange-500/10 transition-all cursor-pointer group"
                >
                  <div className="flex justify-between items-start">
                    <div className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Heart className="w-5.5 h-5.5" />
                    </div>
                    <span className="text-[10px] font-extrabold text-orange-700 bg-orange-50/70 border border-orange-100/40 px-2 py-0.5 rounded-full">
                      打卡进度
                    </span>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-gray-400 block">今日提醒完成</span>
                    <span className="text-[15px] font-extrabold text-gray-950 mt-0.5 block">
                      {completedCount} / {parentTasks.length || 4}项
                    </span>
                  </div>
                </div>

                {/* 4. Unread message count badges card */}
                <div 
                  onClick={() => setView('latest-messages')}
                  className="col-span-2 bg-white rounded-3xl px-4.5 py-4 border border-emerald-950/[0.015] shadow-[0_4px_20px_rgba(0,106,101,0.01)] flex items-center justify-between min-h-24 hover:border-rose-500/10 transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <MessageSquare className="w-5.5 h-5.5" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-gray-400 block">有声有回音</span>
                      <span className="text-[15px] font-extrabold text-gray-950 mt-0.5 block">
                        {chatCount} 条温馨留言
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {unreadMessageCount > 0 && (
                      <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-500 text-white flex items-center justify-center text-[10px] font-bold shadow-sm ring-2 ring-white">
                        {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
                      </span>
                    )}
                    <ChevronRight className="w-5 h-5 text-gray-300" />
                  </div>
                </div>

              </section>

              {/* Action Hub - Styled Quick Entry Items */}
              <section className="space-y-3">
                <h3 className="text-[11px] font-bold text-emerald-800 uppercase tracking-widest pl-1.5">便捷守护面板</h3>
                <div className="grid grid-cols-2 gap-3">
                  
                  {/* Link 1: Records history list */}
                  <button 
                    onClick={() => setView('peace-records')}
                    className="bg-white p-4.5 rounded-2xl border border-emerald-950/[0.015] hover:border-[#006a65]/20 hover:bg-emerald-50/20 active:scale-95 transition-all text-left flex items-center gap-3.5 shadow-sm"
                  >
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#006a65] flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="block font-extrabold text-xs text-gray-900">平安日记</span>
                      <span className="block text-[10.5px] text-gray-400 mt-0.5">查看打卡线</span>
                    </div>
                  </button>

                  {/* Link 2: Screen assistance triggers */}
                  <button 
                    onClick={() => setView('screen-sharing')}
                    className="bg-white p-4.5 rounded-2xl border border-emerald-950/[0.015] hover:border-teal-500/20 hover:bg-teal-50/20 active:scale-95 transition-all text-left flex items-center gap-3.5 shadow-sm"
                  >
                    <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="block font-extrabold text-xs text-gray-900">投屏协作</span>
                      <span className="block text-[10.5px] text-gray-400 mt-0.5">远程遥控桌面</span>
                    </div>
                  </button>

                  {/* Link 4: Alarm notifications SOS panel */}
                  <button 
                    onClick={() => {
                      setView('latest-messages');
                      alert('已启动最高频次联通：拨打长辈专设一键直拨号码中！');
                    }}
                    className="col-span-2 bg-gradient-to-br from-rose-500 to-rose-600 text-white p-4.5 rounded-2xl active:scale-95 transition-all text-left flex items-center gap-3.5 shadow-md shadow-rose-900/10"
                  >
                    <div className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0 font-black text-xs.5">
                      SOS
                    </div>
                    <div>
                      <span className="block font-bold text-xs text-white">紧急热线</span>
                      <span className="block text-[10.5px] text-white/80 mt-0.5">快速呼叫直连</span>
                    </div>
                  </button>

                </div>
              </section>

              {/* Tips Banner */}
              <div className="bg-[#e7f5f2] rounded-2xl p-4 flex gap-3 items-start border border-[#ccdcd4]/30">
                <Info className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5" />
                <p className="text-[11px] text-emerald-900 leading-snug">
                  安声特有<strong className="font-bold">“跨屏交互”</strong>和<strong className="font-bold">“漏打卡追呼”</strong>机制正在后台保驾护航。若长辈在预设时间未平安签到，我们将通过专属电话自动致电查问。
                </p>
              </div>

            </main>
          </div>
        )}

        {/* -------------------- VIEW 2: PROFILE PAGE -------------------- */}
        {view === 'me' && (
          <div className="flex-1 flex flex-col animate-fade-in min-h-0">
            <header className="flex justify-between items-center px-5 h-20 bg-white/70 backdrop-blur-md sticky top-0 z-10 border-b border-gray-100 shrink-0">
              <h1 className="text-lg font-extrabold text-gray-900">看护中心</h1>
              <button
                onClick={() => setView('settings')}
                className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-900 flex items-center justify-center active:scale-95"
                aria-label="打开设置"
              >
                <Settings className="w-5 h-5" />
              </button>
            </header>

            <main className="flex-1 overflow-y-auto px-5 py-5 space-y-5 no-scrollbar pb-10">
              
              {/* Profile Card */}
              <div className="bg-gradient-to-r from-emerald-800 to-[#115e59] p-5 rounded-3xl text-white shadow-lg shadow-emerald-950/10 flex items-center gap-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-white/[0.04] rounded-bl-full pointer-events-none" />
                <div className="w-15 h-15 rounded-full overflow-hidden bg-white/10 shrink-0 border border-white/20 p-0.5">
                  <img 
                    alt="child profile avatar" 
                    className="w-full h-full rounded-full object-cover" 
                    src={childAvatar}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-base font-extrabold truncate">{childName}</h2>
                  <p className="text-xs text-emerald-100/80 mt-0.5 font-medium">{childPhone}</p>
                  <div className="inline-flex items-center gap-1 bg-white/15 px-2.5 py-0.5 rounded-full mt-2 text-[10px] font-bold border border-white/10">
                    <Shield className="w-3 h-3 fill-white/20" />
                    已通过实名认证 · 张贵生的女儿
                  </div>
                </div>
              </div>

              {/* Family Members list section */}
              <section className="bg-white p-4.5 rounded-3xl border border-emerald-950/[0.015] shadow-sm space-y-3">
                <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">我的家庭和协同守护成员</h3>
                <div className="flex items-center gap-3 rounded-2xl bg-emerald-50/55 border border-emerald-100/60 p-3">
                  <div className="w-13 h-13 rounded-full p-[2px] border-2 border-emerald-500 overflow-hidden bg-white relative shrink-0">
                      <img 
                        alt={`${targetParentName}头像`}
                        className="w-full h-full rounded-full object-cover" 
                        src={targetParentAvatar}
                      />
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-extrabold text-gray-900 block">{targetParentName}</span>
                    <span className="text-[10px] font-bold text-emerald-700 mt-0.5 block">
                      备注：{targetParentRemark} · 主要守护对象
                    </span>
                  </div>
                  <button 
                    type="button"
                    onClick={() => {
                      setDraftParentRemark(targetParentRemark);
                      setIsEditingParentRemark(true);
                    }}
                    className="shrink-0 px-2.5 h-8 bg-white border border-emerald-200 text-emerald-800 rounded-xl text-[10px] font-black flex items-center gap-1 active:scale-95"
                  >
                    <Pencil className="w-3 h-3" />
                    编辑备注
                  </button>
                </div>

                {isEditingParentRemark && (
                  <div className="rounded-2xl border border-emerald-100 bg-white p-3 space-y-2 animate-fade-in">
                    <label className="text-[10px] font-black text-gray-500 block">修改您看到的家人备注</label>
                    <input
                      autoFocus
                      value={draftParentRemark}
                      onChange={(event) => setDraftParentRemark(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') handleSaveParentRemark();
                        if (event.key === 'Escape') setIsEditingParentRemark(false);
                      }}
                      maxLength={12}
                      placeholder="例如：爷爷、爸爸、外公"
                      className="w-full h-10 px-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-[#006a65]"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingParentRemark(false)}
                        className="flex-1 h-9 bg-gray-100 text-gray-600 rounded-xl text-xs font-bold active:scale-95"
                      >
                        取消
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveParentRemark}
                        className="flex-1 h-9 bg-[#006a65] text-white rounded-xl text-xs font-black active:scale-95"
                      >
                        保存备注
                      </button>
                    </div>
                  </div>
                )}

                <button 
                  onClick={() => setShowAddFamilyInline(!showAddFamilyInline)}
                  className={`w-full h-11 rounded-2xl border-2 border-dashed flex items-center justify-center gap-2 text-xs font-black transition-all active:scale-[0.98] ${
                    showAddFamilyInline
                      ? 'border-rose-200 bg-rose-50 text-rose-600'
                      : 'border-gray-200 bg-gray-50 text-gray-500 hover:border-emerald-300 hover:text-emerald-700'
                  }`}
                >
                  <PlusCircle className="w-4 h-4" />
                  {showAddFamilyInline ? '取消添加家人' : '添加新的家人或协同守护人'}
                </button>

                {/* Inline form to Add Family Member */}
                {showAddFamilyInline && (
                  <form onSubmit={handleSendFamilyInvite} className="pt-3 border-t border-gray-100 space-y-3 px-1 animate-slide-up">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 block uppercase tracking-wider">手机号码</label>
                      <input 
                        type="tel" 
                        placeholder="请输入正确的 11 位手机号..." 
                        value={addPhone}
                        onChange={(e) => setAddPhone(e.target.value)}
                        className="w-full h-10 px-3 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:border-[#006a65] outline-none font-bold text-gray-800"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 block uppercase tracking-wider">守护称呼</label>
                      <div className="flex flex-wrap gap-1.5">
                        {['二儿子', '大女儿', '外孙', '志愿者'].map((rel) => (
                          <button 
                            key={rel}
                            type="button"
                            onClick={() => setRelationshipType(rel)}
                            className={`px-3 py-1 border rounded-lg text-xs font-bold transition-all ${
                              relationshipType === rel 
                                ? 'bg-[#006a65] border-[#006a65] text-white' 
                                : 'bg-white border-gray-250 text-gray-600'
                            }`}
                          >
                            {rel}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button 
                      type="submit"
                      className="w-full h-10 bg-[#006a65] text-white font-extrabold rounded-xl text-xs active:scale-95 transition-all flex items-center justify-center gap-1.5 shadow"
                    >
                      <Send className="w-3.5 h-3.5" />
                      发送邀请并绑定
                    </button>
                  </form>
                )}
              </section>

              {/* Consolidated Interactive Guardian Toggles & Device Gateway Indicators */}
              <section className="bg-white rounded-3xl p-5 border border-emerald-950/[0.015] shadow-sm space-y-4">
                <div className="border-b border-gray-100 pb-2">
                  <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">
                    系统设置 & 关联设备
                  </h3>
                </div>

                {/* Direct switch: SOS Alert */}
                <div className="flex items-center justify-between py-1">
                  <div className="flex-1 pr-4">
                    <h4 className="text-xs.5 font-extrabold text-gray-950">🚨 SOS 紧急外呼蜂鸣</h4>
                    <p className="text-[10px] text-gray-405 mt-0.5 leading-relaxed font-bold">长辈求助时，我的手机发出高亮外呼提示</p>
                  </div>
                  <div 
                    onClick={() => setSosAlertEnabled(!sosAlertEnabled)}
                    className={`w-10 h-6.5 rounded-full px-0.5 flex items-center cursor-pointer transition-all ${
                      sosAlertEnabled ? 'bg-[#006a65]' : 'bg-gray-200'
                    }`}
                  >
                    <div className={`w-5.2 h-5.2 rounded-full bg-white shadow-md transform transition-transform ${sosAlertEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                  </div>
                </div>

                {/* Direct switch: Geofence checkin */}
                <div className="flex items-center justify-between py-1">
                  <div className="flex-1 pr-4">
                    <h4 className="text-xs.5 font-extrabold text-gray-950">📍 社区安全电子围栏</h4>
                    <p className="text-[10px] text-gray-405 mt-0.5 leading-relaxed font-bold">长辈离开小区范围2公里时自动智能预警</p>
                  </div>
                  <div 
                    onClick={() => setSafeCheckEnabled(!safeCheckEnabled)}
                    className={`w-10 h-6.5 rounded-full px-0.5 flex items-center cursor-pointer transition-all ${
                      safeCheckEnabled ? 'bg-[#006a65]' : 'bg-gray-200'
                    }`}
                  >
                    <div className={`w-5.2 h-5.2 rounded-full bg-white shadow-md transform transition-transform ${safeCheckEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                  </div>
                </div>

                {/* Direct switch: Health Check-in updates */}
                <div className="flex items-center justify-between py-1">
                  <div className="flex-1 pr-4">
                    <h4 className="text-xs.5 font-extrabold text-gray-950">💊 起居服药提醒同步</h4>
                    <p className="text-[10px] text-gray-405 mt-0.5 leading-relaxed font-bold">长辈在主板打卡确认日常服药时即时收到推送</p>
                  </div>
                  <div 
                    onClick={() => setHealthAlertEnabled(!healthAlertEnabled)}
                    className={`w-10 h-6.5 rounded-full px-0.5 flex items-center cursor-pointer transition-all ${
                      healthAlertEnabled ? 'bg-[#006a65]' : 'bg-gray-200'
                    }`}
                  >
                    <div className={`w-5.2 h-5.2 rounded-full bg-white shadow-md transform transition-transform ${healthAlertEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                  </div>
                </div>

                {/* Inline device information indicator */}
                <div className="pt-3 border-t border-gray-100 flex items-center justify-between mt-1">
                  <div className="flex items-center gap-2 flex-1">
                    <Smartphone className="w-4.5 h-4.5 text-[#006a65] shrink-0" />
                    <div>
                      <h5 className="text-xs font-bold text-gray-905">关联宿主平板</h5>
                      <p className="text-[10px] text-gray-400 mt-0.5">华为 MatePad Pro 11</p>
                      <p className="text-[9.5px] text-[#006a65] font-black flex items-center gap-1 mt-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        云端安全网关已连线 (主控制台)
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={() => alert('已激活摄像头！对准长辈随行设备的绑定二维码，扫码即可绑定新设备。')}
                    className="px-2 py-1.5 bg-gray-50 border border-gray-200 hover:border-[#006a65] text-gray-700 text-[10px] font-bold rounded-lg transition shrink-0"
                  >
                    绑定新端
                  </button>
                </div>
              </section>

              {/* Secure statement & hotline guidance */}
              <div className="p-4.5 bg-emerald-50/65 rounded-3xl border border-emerald-100/55 flex gap-3 items-start text-left">
                <HelpCircle className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5 animate-bounce" />
                <div>
                  <p className="text-xs font-extrabold text-emerald-950">数据安全与隐私保障说明</p>
                  <p className="text-[10px] text-emerald-900 leading-relaxed mt-1 font-semibold">
                    安声系统汇流的所有定位、状态和有声留言均通过端对端加密。若在使用过程中有任何疑问，可拨打客服守护热线：
                    <a href="tel:4001234567" className="text-[#006a65] underline ml-1 font-bold">400-123-4567 (免服务费)</a>
                  </p>
                </div>
              </div>

              {/* Logout Action BTN */}
              <button 
                onClick={onLogout}
                className="w-full h-12 bg-rose-50 border border-rose-100 hover:bg-rose-100/40 text-rose-600 rounded-2xl text-xs font-bold transition flex items-center justify-center gap-2 active:scale-95 outline-none "
              >
                <LogOut className="w-4 h-4" />
                切换配对或退出登录
              </button>

            </main>
          </div>
        )}

        {/* -------------------- VIEW 3: PEACE DIARY TIMELINE -------------------- */}
        {view === 'peace-records' && (
          <div className="flex-1 flex flex-col animate-fade-in min-h-0">
            <header className="flex items-center px-4 h-16 bg-white border-b border-gray-100 shrink-0 sticky top-0 z-10">
              <button 
                onClick={() => setView('home')} 
                className="w-9 h-9 flex items-center justify-center hover:bg-gray-50 text-gray-700 rounded-full outline-none"
              >
                <ChevronLeft className="w-5.5 h-5.5" />
              </button>
              <h1 className="text-[15px] font-extrabold text-[#191c1e] flex-1 text-center pr-9">平安状态与足迹日记</h1>
            </header>

            <main className="flex-1 overflow-y-auto px-5 py-5 no-scrollbar">
              
              <div className="mb-5 bg-gradient-to-r from-emerald-50 to-emerald-100/50 p-4.5 rounded-2xl text-center border border-emerald-200/50">
                <span className="text-[10.5px] font-bold text-emerald-800 block uppercase tracking-wider">最近7天平安打卡率</span>
                <h3 className="text-[15px] font-extrabold text-emerald-950 mt-1 flex items-center justify-center gap-1">
                  正常守护中 · 本周已累计安全 24 次
                </h3>
              </div>

              {/* Timelines container */}
              <div className="relative border-l border-emerald-100 ml-4.5 pl-6.5 space-y-7 py-2">
                {logs.length > 0 ? (
                  logs.map((log) => {
                    const isSafe = log.type === 'safe';
                    const isSOS = log.type === 'sos' || log.type === 'discomfort';
                    
                    return (
                      <div key={log.id} className="relative group">
                        {/* Bullet indicators */}
                        <div className={`absolute -left-[32px] top-1 w-4.5 h-4.5 rounded-full border-3 border-white flex items-center justify-center shadow-md ${
                          isSafe ? 'bg-emerald-500' : isSOS ? 'bg-rose-500' : 'bg-gray-400'
                        }`}>
                          <div className="w-[5px] h-[5px] rounded-full bg-white" />
                        </div>

                        <div>
                          <div className="flex justify-between items-center text-[10px] font-extrabold text-gray-400 tracking-wider">
                            <span>{log.date}</span>
                            <span>{log.time}</span>
                          </div>
                          <div className={`p-4 rounded-2xl border border-emerald-950/[0.015] shadow-[0_2px_12px_rgba(0,0,0,0.01)] mt-2 ${
                            isSOS ? 'bg-gradient-to-br from-rose-50 to-rose-100/30 border-rose-100 text-rose-950' : 'bg-white'
                          } hover:shadow-md transition-shadow`}>
                            <p className="text-xs.5 font-bold text-gray-800 flex items-center gap-2">
                              <span className="text-sm">{log.emoji}</span>
                              <span>{log.details}</span>
                            </p>
                            <span className="text-[9px] text-gray-400 block mt-2 font-bold tracking-wider">已由安声防伪安全链本地加密</span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  // Elegant Mock timeline placeholder matching spec dates
                  <>
                    <div className="relative">
                      <div className="absolute -left-[32px] top-1 w-4.5 h-4.5 rounded-full border-3 border-white bg-emerald-500 flex items-center justify-center shadow-md">
                        <div className="w-1 h-1 rounded-full bg-white" />
                      </div>
                      <div>
                        <div className="flex justify-between items-center text-[10px] font-semibold text-gray-400">
                          <span>06.17 今天</span>
                          <span>09:18</span>
                        </div>
                        <div className="p-4 rounded-2xl border border-gray-100 bg-white mt-2 shadow-sm">
                          <p className="text-xs.5 font-bold text-gray-800">🟢 {targetParentLabel}在老人端主面板点击“报平安”</p>
                          <span className="text-[9px] text-emerald-600 block mt-1.5 font-bold">健康状况良好，心情愉悦</span>
                        </div>
                      </div>
                    </div>

                    <div className="relative">
                      <div className="absolute -left-[32px] top-1 w-4.5 h-4.5 rounded-full border-3 border-white bg-[#cd8745] flex items-center justify-center shadow-md">
                        <div className="w-1 h-1 rounded-full bg-white" />
                      </div>
                      <div>
                        <div className="flex justify-between items-center text-[10px] font-semibold text-gray-400">
                          <span>06.16 昨天</span>
                          <span>10:35</span>
                        </div>
                        <div className="p-4 rounded-2xl border border-gray-105 bg-white mt-2 shadow-sm">
                          <p className="text-xs.5 font-bold text-amber-800">🕒 稍晚报平安打卡</p>
                          <span className="text-[10px] text-gray-500 block mt-1">比日常习惯打卡延后 1.1 小时，因外出买菜。</span>
                        </div>
                      </div>
                    </div>

                    <div className="relative text-rose-600">
                      <div className="absolute -left-[32px] top-1 w-4.5 h-4.5 rounded-full border-3 border-white bg-rose-500 flex items-center justify-center shadow-sm">
                        <div className="w-1 h-1 rounded-full bg-white" />
                      </div>
                      <div>
                        <div className="flex justify-between items-center text-[10px] font-bold text-rose-400">
                          <span>06.15 前天</span>
                          <span>09:30</span>
                        </div>
                        <div className="p-4 rounded-2xl border border-rose-100 bg-rose-50/50 mt-2 shadow-sm">
                          <p className="text-xs.5 font-bold text-rose-950">🚨 触发漏打卡声能追呼提醒</p>
                          <span className="text-[10px] text-rose-800 block mt-1">长辈起居稍后，系统已通过安声语音外呼确认安全。</span>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

            </main>
          </div>
        )}

        {/* -------------------- VIEW 4: SCREEN ASSISTANCE REMOTE COLLAB -------------------- */}
        {view === 'screen-sharing' && (
          <div className="flex-1 flex flex-col animate-fade-in min-h-0">
            <header className="flex items-center px-4 h-16 bg-white border-b border-gray-100 shrink-0 sticky top-0 z-10 animate-fade-in">
              <button 
                onClick={() => setView('home')} 
                className="w-9 h-9 flex items-center justify-center hover:bg-gray-50 text-gray-700 rounded-full"
              >
                <ChevronLeft className="w-5.5 h-5.5" />
              </button>
              <h1 className="text-[15px] font-extrabold text-gray-900 flex-1 text-center pr-9">同屏视听与桌面协作</h1>
            </header>

            <main className="flex-1 overflow-y-auto px-5 py-5 space-y-5 no-scrollbar">
              
              {/* Check if screen assistance is active */}
              {activeAssists.length > 0 && activeAssists[0].status === 'active' ? (
                /* LIVE INTERACTIVE REMOTE DESKTOP & ASSISTANCE BOARD */
                <div className="space-y-4 animate-fade-in text-gray-800">
                  
                  {/* Status strip */}
                  <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 px-4 py-2.5 rounded-2xl text-[11px] font-bold text-emerald-850 shadow-2xs">
                    <span className="flex items-center gap-1.5 text-emerald-950">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      屏幕协作已连接
                    </span>
                    <button 
                      onClick={() => handleDisconnectScreenShare(activeAssists[0].id)}
                      className="px-2.5 py-1.5 rounded-xl bg-red-105 hover:bg-red-200 text-red-700 transition font-black text-[9.5px] cursor-pointer"
                      style={{ backgroundColor: '#fee2e2' }}
                    >
                      🔌 断开协助
                    </button>
                  </div>

                  {/* HIGH-FIDELITY INTERACTIVE MOCK PHONE DEPT SCREEN CLONE */}
                  <div className="bg-slate-950 rounded-3xl p-3 border border-slate-800 shadow-xl relative overflow-hidden flex flex-col pt-3 z-0">
                    
                    {/* Screen banner */}
                    <div className="flex justify-between items-center text-[9px] text-gray-400 px-1 pb-1.5 border-b border-gray-900 mb-2 font-mono">
                      <span className="flex items-center gap-1 text-emerald-400 font-black">
                        <Tv className="w-3" />
                        长辈实时同屏共享画面（仅提供画笔标注）
                      </span>
                      <span>
                        当前：{
                          elderStep === 'elder-launcher' ? '模拟手机桌面' :
                          elderStep === 'elder-home' ? '安声守护主页' :
                          elderStep === 'report-safe' ? '长辈一键安全报备' :
                          elderStep === 'daily-health' ? '长辈日常打卡' :
                          elderStep === 'contacts-list' ? '联系人列表' : '其他应用程序'
                        }
                      </span>
                    </div>

                    {/* RENDER THE LIVE ELDER COMPONENT DIRECTLY IN THE SCREEN SHARE PREVIEW WITH POINTER CLICKS */}
                    <div className="bg-slate-900 rounded-2xl flex flex-col items-center justify-start overflow-hidden relative select-none group py-4">
                      {/* Scaled wrapper to prevent DOM layout overflow and make it fit perfectly */}
                      <div className="w-[294px] h-[590px] relative overflow-hidden flex items-center justify-center">
                        {/* Physical border and shadow frame wrapper with custom dimensions matching 365x745 scaled down */}
                        <div className="w-[377px] h-[757px] bg-slate-950 rounded-[36px] p-[6px] shadow-2xl absolute flex flex-col hover:border-teal-700/80 transition-all border border-slate-800/40 shrink-0 scale-[0.78] origin-center">
                        {/* Clicking on this inner display shell registers 100% accurate display-area coordinates */}
                        <div 
                          className="w-full h-full bg-[#fff8f3] rounded-[30px] overflow-hidden relative select-none flex flex-col cursor-crosshair"
                        >
                          {/* Inner scaled container: 100% matches elder viewport dimensions (365x745) */}
                          <PhoneViewport 
                            embedded={true}
                            scrollSyncState={
                              elderScrollState ||
                              activeAssistRequest?.scrollState ||
                              activeAssists[0]?.scrollState
                            }
                            scrollSyncStep={elderStep}
                            onClickCapture={async (e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              const rect = e.currentTarget.getBoundingClientRect();
                              const x = ((e.clientX - rect.left) / rect.width) * 100;
                              const y = ((e.clientY - rect.top) / rect.height) * 100;
                              
                              if (onLaserPointerTrigger) {
                                  onLaserPointerTrigger(x, y);
                              }
                              
                              if (activeAssists[0]) {
                                await DbHelper.updateAssistanceUiState(activeAssists[0].id, {
                                  highlightX: x,
                                  highlightY: y,
                                  highlightType: activeTool
                                });
                              }
                            }}
                            onMouseDownCapture={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                            }}
                            onMouseUpCapture={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                            }}
                            onTouchStartCapture={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              const rect = e.currentTarget.getBoundingClientRect();
                              if (e.touches[0]) {
                                const x = ((e.touches[0].clientX - rect.left) / rect.width) * 100;
                                const y = ((e.touches[0].clientY - rect.top) / rect.height) * 100;
                                if (onLaserPointerTrigger) {
                                  onLaserPointerTrigger(x, y);
                                }
                                if (activeAssists[0]) {
                                  DbHelper.updateAssistanceUiState(activeAssists[0].id, {
                                    highlightX: x,
                                    highlightY: y,
                                    highlightType: activeTool
                                  });
                                }
                              }
                            }}
                            onTouchEndCapture={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                            }}
                            className="w-[365px] h-[745px] overflow-hidden no-scrollbar pointer-events-auto shadow-inner" 
                            style={{ width: '365px', height: '745px' }}
                          >
                            <div className={`elder-font-scaled elder-font-level-${elderFontSize} pointer-events-none select-none w-full h-full flex flex-col`}>
                              {(() => {
                              const simulatedElder: AppUser = elderProfile || {
                                uid: 'elder_sim_uid',
                                name: '张贵生',
                                role: 'elder',
                                phone: '13812345678',
                                avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDZ6haFiXZPhtxz5xt8NZ8ta_6KXXbFAZHF5w5E5V9UADjO_FRW3SWBRMTWXmE0JXfjbad-dFwW9SAav0mlNTLhjei7JtjTCuGrLLsHxSrwnZLi0lUhtihdxm8JUjySF4RwajjGLlCqusqH8EyXyrm7CLCpwMg5CnqOqX0wbuxORB2ff1vtfaIOYo9cvbSEAJrukaDtCX1EJuprs3wA6yz_exs-0Y7CLYcLp0asEtds1hjiHavQvgT8n5PUHAtFYdZDPdtqFP1Ju75d1OA'
                              };

                              switch (elderStep) {
                                case 'elder-home':
                                  return (
                                    <ElderHome 
                                      user={simulatedElder} 
                                      onNavigate={(next) => onChangeElderStep?.(next)} 
                                      onLogout={() => {}}
                                      fontSize={elderFontSize}
                                      mode="embedded"
                                      view={
                                        elderUiState?.homeView ||
                                        activeAssistRequest?.elderUiState?.homeView ||
                                        activeAssists[0]?.elderUiState?.homeView ||
                                        'home'
                                      }
                                      soundEnabled={
                                        elderUiState?.soundEnabled ??
                                        activeAssistRequest?.elderUiState?.soundEnabled ??
                                        activeAssists[0]?.elderUiState?.soundEnabled ??
                                        true
                                      }
                                    />
                                  );
                                case 'report-safe':
                                  return (
                                    <ReportSafe 
                                      user={simulatedElder} 
                                      onBack={() => onChangeElderStep?.('elder-home')} 
                                      onSuccess={() => onChangeElderStep?.('safe-success')}
                                      onNavigate={(next) => onChangeElderStep?.(next)}
                                    />
                                  );
                                case 'safe-success':
                                  return (
                                    <SafeSuccess onBackToHome={() => onChangeElderStep?.('elder-home')} />
                                  );
                                case 'discomfort-report':
                                  return (
                                    <DiscomfortReport 
                                      user={simulatedElder} 
                                      onBack={() => onChangeElderStep?.('report-safe')} 
                                      onNavigate={(next) => onChangeElderStep?.(next)}
                                    />
                                  );
                                case 'say-phrase':
                                  return (
                                    <SayPhrase 
                                      user={simulatedElder} 
                                      onBack={() => onChangeElderStep?.('elder-home')} 
                                      onNavigate={(next) => onChangeElderStep?.(next)}
                                      onRequestAssistance={() => {}}
                                    />
                                  );
                                case 'assistance-screen':
                                  return (
                                    <div className="p-6 text-center space-y-4 pt-16 h-full flex flex-col justify-center bg-[#fff8f3]">
                                      <h2 className="text-xl font-bold text-teal-850 animate-pulse">屏幕同步呼叫中</h2>
                                      <div className="w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center mx-auto text-xl font-extrabold animate-pulse">📞</div>
                                      <p className="text-xs text-gray-550 leading-relaxed font-semibold">由于长辈张贵生发起求助，双端已自动接入并处于实时同步代指引模式。</p>
                                    </div>
                                  );
                                case 'contacts-list':
                                  return (
                                    <ContactsList 
                                      user={simulatedElder} 
                                      onNavigate={(next) => onChangeElderStep?.(next)} 
                                      mode="embedded"
                                    />
                                  );
                                case 'add-member':
                                  return (
                                    <AddFamilyMember 
                                      user={simulatedElder} 
                                      onBack={() => onChangeElderStep?.('contacts-list')} 
                                      onNavigate={(next) => onChangeElderStep?.(next)}
                                    />
                                  );
                                case 'daily-health':
                                  return (
                                    <DailyHealth 
                                      user={simulatedElder} 
                                      onBack={() => onChangeElderStep?.('elder-home')} 
                                    />
                                  );
                                case 'peace-records':
                                  return (
                                    <PeaceRecords 
                                      user={simulatedElder} 
                                      onBack={() => onChangeElderStep?.('report-safe')} 
                                    />
                                  );
                                case 'sos-screen':
                                  return (
                                    <SosScreen 
                                      user={simulatedElder} 
                                      onBack={() => onChangeElderStep?.('elder-home')} 
                                    />
                                  );
                                case 'elder-account-settings':
                                  return (
                                    <ElderAccountSettings
                                      user={simulatedElder}
                                      onBack={() => onChangeElderStep?.('elder-home')}
                                      mode="embedded"
                                    />
                                  );
                                case 'elder-launcher':
                                  return (
                                    <SimulatedHomeScreen
                                      role="elder"
                                      onOpenApp={() => onChangeElderStep?.('elder-home')}
                                      isAssistanceActive={activeAssists[0]?.status === 'active'}
                                      fontSize={elderFontSize}
                                      onChangeFontSize={(sz) => onChangeElderFontSize?.(sz)}
                                      user={simulatedElder}
                                      currentElderStep={elderStep}
                                      syncedPage={
                                        elderUiState?.launcherPage ??
                                        activeAssistRequest?.elderUiState?.launcherPage ??
                                        activeAssists[0]?.elderUiState?.launcherPage ??
                                        0
                                      }
                                      syncedSubApp={
                                        elderUiState?.launcherSubApp ||
                                        activeAssistRequest?.elderUiState?.launcherSubApp ||
                                        activeAssists[0]?.elderUiState?.launcherSubApp ||
                                        'none'
                                      }
                                    />
                                  );
                                default:
                                  return (
                                    <ElderHome 
                                      user={simulatedElder} 
                                      onNavigate={(next) => onChangeElderStep?.(next)} 
                                      onLogout={() => {}}
                                      fontSize={elderFontSize}
                                      view={
                                        elderUiState?.homeView ||
                                        activeAssistRequest?.elderUiState?.homeView ||
                                        activeAssists[0]?.elderUiState?.homeView ||
                                        'home'
                                      }
                                      soundEnabled={
                                        elderUiState?.soundEnabled ??
                                        activeAssistRequest?.elderUiState?.soundEnabled ??
                                        activeAssists[0]?.elderUiState?.soundEnabled ??
                                        true
                                      }
                                    />
                                  );
                              }
                            })()}
                            </div>
                          </PhoneViewport>

                          {/* Local feedback indicator for the currently drawn marker inside the 1 to 1 coordinate container */}
                          {activeAssists[0].highlightType && activeAssists[0].highlightType !== 'none' && activeAssists[0].highlightX !== undefined && activeAssists[0].highlightY !== undefined && (
                            <div 
                              className="absolute pointer-events-none transition-all duration-300 transform -translate-x-1/2 -translate-y-1/2 z-50"
                              style={{ left: `${activeAssists[0].highlightX}%`, top: `${activeAssists[0].highlightY}%` }}
                            >
                              {activeAssists[0].highlightType === 'circle' ? (
                                <div className="relative flex items-center justify-center">
                                  <span className="absolute inline-flex h-12 w-12 rounded-full bg-amber-500 opacity-55 animate-ping" />
                                  <span className="relative inline-flex rounded-full h-5.5 w-5.5 bg-amber-600 shadow-md border-2 border-white flex items-center justify-center text-[10px] text-white" style={{ backgroundColor: '#f59e0b' }}>
                                    🎯
                                  </span>
                                </div>
                              ) : (
                                <div className="relative flex flex-col items-center">
                                  <div className="bg-teal-650 text-white font-black text-[9px] px-1.5 py-0.5 rounded shadow-lg border border-white flex items-center gap-1" style={{ backgroundColor: '#0d9488' }}>
                                    📍 请按此处
                                  </div>
                                  <div className="text-teal-650 text-xs font-extrabold -mt-1 animate-bounce" style={{ color: '#0d9488' }}>👇</div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SCREEN ASSISTANCE TOOLBOX CONTROLS */}
                <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-4 shadow-sm animate-fade-in text-left">
                  <div>
                    <span className="text-[10px] font-black tracking-widest text-[#006a65] uppercase block">🛠️ 远程同屏标注画笔</span>
                    <p className="text-[10px] font-bold text-gray-450 mt-1">
                      请在下方【选择工具】，然后在长辈手机共享画面上【直接点击】对应按钮位置即可绘制，长辈屏幕将实时同步高亮显示！
                    </p>
                  </div>

                  {/* Step 1: Tool Selection Selector */}
                  <div className="flex gap-2.5">
                    <button
                      onClick={() => setActiveTool('circle')}
                      className={`flex-1 filter py-2 rounded-2xl text-[11px] font-black tracking-wider transition-all flex items-center justify-center gap-1.5 border cursor-pointer ${
                        activeTool === 'circle' 
                          ? 'bg-amber-50 border-amber-300 text-amber-955 font-extrabold shadow-xs scale-[1.02]' 
                          : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <span className="text-sm">🎯</span>
                      <span>圆圈标注工具</span>
                    </button>

                    <button
                      onClick={() => setActiveTool('arrow')}
                      className={`flex-1 filter py-2 rounded-2xl text-[11px] font-black tracking-wider transition-all flex items-center justify-center gap-1.5 border cursor-pointer ${
                        activeTool === 'arrow' 
                          ? 'bg-teal-50 border-teal-300 text-teal-950 font-extrabold shadow-xs scale-[1.02]' 
                          : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <span className="text-sm">⬇️</span>
                      <span>箭头指向工具</span>
                    </button>

                    <button
                      onClick={async () => {
                        if (activeAssists[0]) {
                          await DbHelper.updateAssistanceUiState(activeAssists[0].id, {
                            highlightType: 'none',
                            highlightX: 0,
                            highlightY: 0
                          });
                        }
                      }}
                      className="px-3 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-2xl text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-all active:scale-95"
                      title="擦除所有屏幕标注"
                    >
                      <span>🧹</span>
                      <span>擦除</span>
                    </button>
                  </div>

                  <p className="text-[9px] font-bold text-gray-400 border-t border-gray-100 pt-3">
                    协作期间仅提供视觉标注，长辈仍在自己的设备上完成实际操作。
                  </p>
                </div>
                </div>
              ) : (
                /* STANDBY/CALLING VIEW FORM */
                <>
                  {/* status indicator */}
                  <div className="flex items-center justify-center gap-1.5 bg-emerald-50 border border-emerald-100 px-4 py-1.5 rounded-full w-fit mx-auto text-xs font-bold text-emerald-800">
                    <Shield className="w-3.5 h-3.5" />
                    随时可申请代为操控长辈设备
                  </div>

                  {/* Main abstract illustration box */}
                  <div className="bg-white rounded-3xl border border-emerald-950/[0.015] p-5.5 shadow-sm flex flex-col items-center text-center space-y-5.5 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/[0.02] rounded-bl-full pointer-events-none" />
                    <div className="absolute bottom-0 left-0 w-20 h-20 bg-amber-500/[0.02] rounded-tr-full pointer-events-none" />
                    
                    {/* Simulated connection line placeholder */}
                    <div className="w-full max-w-[280px] h-32 relative bg-gray-50/70 rounded-2xl border border-gray-100 flex items-center justify-center overflow-hidden p-4">
                      <div className="w-15 h-24 border border-emerald-200 bg-white rounded-xl flex flex-col p-1.5 z-10 shadow-sm shrink-0">
                        <span className="text-[7px] block font-extrabold text-[#006a65] tracking-tight">长辈端 (平板)</span>
                        <div className="flex-1 rounded-lg bg-emerald-500/10 mt-1 flex items-center justify-center font-extrabold text-[10px] text-[#006a65]">
                          张贵生
                        </div>
                      </div>
                      
                      <div className="flex-1 border-t-2 border-dashed border-emerald-500/30 mx-2.5 relative z-0">
                        <span className="absolute top-[-10px] left-1/2 transform -translate-x-1/2 text-[8px] font-extrabold text-[#006a65] bg-white px-1.5 py-0.5 rounded-full border border-emerald-100 animate-pulse">
                          同屏未连接
                        </span>
                      </div>

                      <div className="w-15 h-24 border border-teal-200 bg-white rounded-xl flex flex-col p-1.5 z-10 shadow-sm shrink-0">
                        <span className="text-[7px] block font-extrabold text-teal-700 tracking-tight">子女端 (手机)</span>
                        <div className="flex-1 rounded-lg bg-teal-500/10 mt-1 flex items-center justify-center font-extrabold text-[10px] text-teal-600">
                          大强 (你)
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5 px-2">
                      <h2 className="text-sm font-extrabold text-gray-900">远程同屏指引及系统代设置</h2>
                      <p className="text-xs text-gray-500 leading-relaxed font-semibold">
                        当听到长辈说「这个地方我看不懂呀」或「降压药我搞不来怎么录」时，一键开启！您可看到投屏，用「远程画笔」红圈示意，或直接代客点击配置！
                      </p>
                    </div>

                    {/* Check calling state */}
                    {activeAssists.length > 0 && activeAssists[0].status === 'calling' ? (
                      <div className="w-full text-center space-y-2">
                        <div className="py-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs font-bold leading-normal animate-pulse">
                          ⏳ 呼叫已发出！等待长辈平板授权同意中...
                        </div>
                        <button 
                          onClick={() => handleDisconnectScreenShare(activeAssists[0].id)}
                          className="w-full h-11 border border-red-200 text-red-700 font-extrabold rounded-2xl text-xs bg-red-50/50 cursor-pointer"
                        >
                          取消呼叫
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={handleRequestScreenShare}
                        className="w-full h-12 bg-gradient-to-r from-[#006a65] to-teal-700 text-white font-extrabold rounded-2xl active:scale-95 shadow-md shadow-emerald-950/10 flex items-center justify-center gap-2 text-xs transition cursor-pointer"
                      >
                        <Smartphone className="w-4.5 h-4.5" />
                        开启屏幕协作
                      </button>
                    )}
                  </div>
                </>
              )}

              <p className="text-center text-[10px] text-gray-400 flex items-center justify-center gap-1.5 font-medium">
                <Lock className="w-3.5 h-3.5 text-gray-300" />
                操作控制涉及长辈隐私保护，必需双向点击安全同意
              </p>

            </main>
          </div>
        )}

        {/* -------------------- VIEW 5: HEALTH REMINDERS SCHEDULER -------------------- */}
        {view === 'health-reminders' && (
          <div className="flex-1 flex flex-col animate-fade-in min-h-0">
            <header className="flex items-center px-4 h-16 bg-white border-b border-gray-100 shrink-0 sticky top-0 z-10">
              <button 
                onClick={() => setView('home')} 
                className="w-9 h-9 flex items-center justify-center hover:bg-gray-50 text-gray-700 rounded-full"
              >
                <ChevronLeft className="w-5.5 h-5.5" />
              </button>
              <h1 className="text-[15px] font-extrabold text-gray-900 flex-1 text-center pr-9">健康计划与打卡配置</h1>
            </header>

            <main className="flex-1 overflow-y-auto px-5 py-4 space-y-4 no-scrollbar">
              
              <div className="bg-gradient-to-r from-orange-50 to-orange-100/30 rounded-2xl p-4 text-center border border-orange-200/50">
                <span className="text-xs font-bold text-orange-950">今天还有</span>
                <span className="text-xl font-black text-rose-600 px-1.5">{parentTasks.length - completedCount}</span>
                <span className="text-xs font-bold text-orange-950">项生活打卡待长辈点击确认</span>
              </div>

              {/* Tasks lists */}
              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-4.5 space-y-4.5">
                {parentTasks.map((task) => (
                  <div key={task.id} className="relative flex gap-3.5 pb-3.5 border-b border-gray-50 last:border-b-0 last:pb-0">
                    <div className="flex flex-col items-center">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shadow-sm ${
                        task.completed ? 'bg-emerald-500 text-white' : 'bg-[#f4efe8] text-[#be7735]'
                      }`}>
                        {task.time}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <p className="text-sm font-extrabold text-gray-900 leading-snug">{task.title}</p>
                          <span className="text-xs text-gray-400 block mt-0.5 mt-1 font-bold">{task.subtitle}</span>
                        </div>
                        <button 
                          onClick={() => handleToggleTask(task)}
                          className={`px-3 py-1 rounded-lg text-[10px] font-black border transition shrink-0 ${
                            task.completed 
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                              : 'bg-white border-orange-200 text-orange-700 hover:bg-orange-50/50'
                          }`}
                        >
                          {task.completed ? '已完成' : '代客点打卡'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* reminder creation form */}
              <form onSubmit={handleAddReminder} className="bg-white rounded-3xl border border-[#006a65]/5 shadow-sm p-5 space-y-4">
                <h3 className="text-xs font-black text-[#006a65] flex items-center gap-2 uppercase tracking-widest pl-0.5">
                  <PlusCircle className="w-4.5 h-4.5" />
                  指派定制新时段打卡任务
                </h3>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 block">打卡标题</label>
                    <input 
                      type="text" 
                      placeholder="提醒事件：例：午餐后吃降压药两粒" 
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200/80 rounded-xl p-3 text-xs focus:bg-white focus:border-[#006a65] outline-none font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 block">补充备注信息 (可选)</label>
                    <input 
                      type="text" 
                      placeholder="备降：例：餐后半小时服用，配温开水" 
                      value={taskSubtitle}
                      onChange={(e) => setTaskSubtitle(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200/80 rounded-xl p-3 text-xs focus:bg-white focus:border-[#006a65] outline-none font-medium"
                    />
                  </div>
                  
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 block">安排提醒时段</label>
                    <input 
                      type="time" 
                      value={taskTime}
                      onChange={(e) => setTaskTime(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200/80 rounded-xl p-3 text-xs focus:bg-white focus:border-[#006a65] outline-none font-extrabold"
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full h-11.5 bg-[#006a65] text-white font-bold rounded-2xl text-xs hover:brightness-105 active:scale-95 transition-all flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <PlusCircle className="w-4 h-4" />
                  创建并实时同步至张爷爷面板
                </button>
              </form>

            </main>
          </div>
        )}

        {/* -------------------- VIEW 6: CHATS & MESSAGES -------------------- */}
        {view === 'latest-messages' && (
          <div className="flex-1 flex flex-col animate-fade-in h-full min-h-0">
            <header className="flex justify-between items-center px-4 h-16 bg-white border-b border-gray-100 z-10 shrink-0 sticky top-0">
              <button 
                onClick={() => setView('home')} 
                className="w-9 h-9 flex items-center justify-center hover:bg-gray-50 text-gray-700 rounded-full"
              >
                <ChevronLeft className="w-5.5 h-5.5" />
              </button>
              <h1 className="text-[15px] font-extrabold text-gray-900 text-center flex-1">留言板 · 有声贴音</h1>
              <button
                onClick={() => void handleClearChatHistory()}
                className="h-9 px-2.5 flex items-center justify-center gap-1 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl text-[10px] font-black active:scale-95"
                title="清空聊天记录"
              >
                <Trash2 className="w-3.5 h-3.5" />
                清空
              </button>
            </header>

            {/* Chat list views */}
            <main className="flex-1 overflow-y-auto px-5 py-4 space-y-4 pb-20 no-scrollbar">
              
              <div className="flex items-center justify-center gap-2 mb-1">
                <div className="h-px flex-1 bg-gray-100" />
                <span className="text-[9px] text-gray-400 font-extrabold tracking-widest">历史通话记录与温馨私信</span>
                <div className="h-px flex-1 bg-gray-100" />
              </div>

              {/* DYNAMIC REAL-TIME CHATS FROM FIRESTORE STATUS_LOGS */}
              {messageLogs.length > 0 ? (
                <div className="flex items-center justify-center gap-2 my-2.5">
                  <div className="h-px flex-1 bg-teal-100/50" />
                  <span className="text-[9px] text-[#006a65] font-black pb-0.5 tracking-wider uppercase">双方真实留言记录</span>
                  <div className="h-px flex-1 bg-teal-100/50" />
                </div>
              ) : (
                <div className="py-14 text-center bg-white/70 rounded-3xl border border-dashed border-emerald-100">
                  <MessageSquare className="w-10 h-10 text-emerald-200 mx-auto" />
                  <p className="text-sm font-black text-gray-500 mt-3">暂无留言</p>
                  <p className="text-[10px] font-bold text-gray-400 mt-1">老人或家人发送信息后会显示在这里</p>
                </div>
              )}

              {messageLogs
                .slice()
                .reverse() // Render older logs first, newer logs at the bottom
                .map((log) => {
                  const isFromChild =
                    log.senderRole === 'child' ||
                    log.details.includes('留言') ||
                    log.details.includes('配置') ||
                    log.details.includes('提醒');

                  if (log.type === 'voice') {
                    if (isFromChild) {
                      return (
                        <div key={log.id} className="flex gap-3 items-start justify-end animate-slide-up">
                          <div className="space-y-1 text-right">
                            <div className="flex items-center justify-end gap-2 text-[10px] font-bold text-gray-400">
                              <span>我</span>
                              <span>{log.time || '刚才'}</span>
                            </div>
                            <div className="bg-[#006a65] rounded-2xl rounded-tr-none p-3 mt-1 text-xs text-white inline-block max-w-[85%] font-bold text-left shadow-md">
                              {log.messageText || (log.details.includes('：') 
                                ? log.details.split('：')[1].replace(/"/g, '') 
                                : log.details)}
                            </div>
                          </div>
                          <div className="w-10 h-10 rounded-full border border-[#006a65]/20 shrink-0 p-0.5 overflow-hidden bg-emerald-50">
                            <img 
                              alt="Me" 
                              className="w-full h-full rounded-full object-cover" 
                              src={childAvatar}
                            />
                          </div>
                        </div>
                      );
                    } else {
                      const isQuickMessage = log.details.includes('问候');
                      const cleanDetails = isQuickMessage 
                        ? log.details.substring(log.details.indexOf('“') + 1, log.details.lastIndexOf('”'))
                        : log.details;
                        
                      return (
                        <div key={log.id} className="flex gap-3 items-start animate-slide-up text-left">
                          <div className="w-10 h-10 rounded-full border border-gray-100 shrink-0 p-0.5 overflow-hidden bg-white">
                            <img 
                              alt="Elder" 
                              className="w-full h-full rounded-full object-cover" 
                              src={targetParentAvatar}
                            />
                          </div>
                          <div className="flex-1 space-y-1">
                            <div className="flex items-center justify-between text-[10px] font-bold text-gray-400">
                              <span className="text-gray-950">{targetParentLabel}</span>
                              <span>{log.time || '刚才'}</span>
                            </div>

                            <div 
                              onClick={() => setPlayingVoiceId(playingVoiceId === log.id ? null : log.id)}
                              className="bg-[#006a65]/5 border border-[#006a65]/10 rounded-2xl rounded-tl-none p-3 mt-1 flex items-center gap-3.5 w-fit pr-5.5 cursor-pointer active:scale-95 transition-all hover:bg-[#006a65]/10"
                            >
                              <button className="w-7 h-7 rounded-full bg-[#006a65] text-white flex items-center justify-center shrink-0">
                                <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                              </button>
                              <div className="flex items-end gap-[3px] h-4">
                                <div className={`w-[3px] h-2.5 bg-[#006a65] rounded-full ${playingVoiceId === log.id ? 'animate-bounce' : ''}`} />
                                <div className={`w-[3px] h-4 bg-[#006a65] rounded-full ${playingVoiceId === log.id ? 'animate-bounce [animation-delay:0.1s]' : ''}`} />
                                <div className={`w-[3px] h-3 bg-[#006a65] rounded-full ${playingVoiceId === log.id ? 'animate-bounce [animation-delay:0.2s]' : ''}`} />
                                <div className={`w-[3px] h-1.5 bg-[#006a65] bg-opacity-65 rounded-full`} />
                              </div>
                              <span className="text-xs font-black text-[#006a65]">语音消息</span>
                            </div>
                            
                            <div className="text-xs text-emerald-950 font-bold leading-normal mt-1.5 bg-emerald-50/70 p-2.5 rounded-xl border border-emerald-200/40 w-fit max-w-[85%] text-left">
                              💬 “{log.messageText || cleanDetails}”
                            </div>
                          </div>
                        </div>
                      );
                    }
                  }

                  if (log.type === 'discomfort') {
                    return (
                      <div key={log.id} className="flex flex-col items-center justify-center py-2 animate-slide-up">
                        <div className="bg-amber-50 border border-amber-200/60 rounded-2xl p-3 text-center max-w-[85%] text-[11px] font-bold text-amber-950 shadow-sm leading-normal">
                          ⚠️ 长辈反馈感到不适 (于 {log.time})：
                          <span className="text-rose-750 block mt-1 font-black underline text-left">{log.details}</span>
                        </div>
                      </div>
                    );
                  }

                  if (log.type === 'sos') {
                    return (
                      <div key={log.id} className="flex flex-col items-center justify-center py-2 animate-slide-up">
                        <div className="bg-rose-50 border border-rose-250 rounded-2xl p-3.5 text-center max-w-[90%] text-xs font-black text-rose-950 shadow-md shadow-rose-950/5 leading-snug animate-pulse">
                          🚨 【紧急求救呼唤】门洞已响铃呼叫 (于 {log.time})：
                          <p className="text-rose-600 block mt-1.5 font-bold text-[11px] text-left">{log.details}</p>
                          <span className="block text-[9.5px] text-gray-400 mt-2 font-normal font-sans text-center">居委会网格协同员已在安排上门查看</span>
                        </div>
                      </div>
                    );
                  }

                  if (log.type === 'safe') {
                    return (
                      <div key={log.id} className="flex flex-col items-center justify-center py-2 animate-slide-up">
                        <div className="bg-emerald-50/80 border border-emerald-100 rounded-full px-4.5 py-1.5 text-center text-[10.5px] font-extrabold text-emerald-800 shadow-sm leading-normal flex items-center gap-1.5">
                          <span>💚 打卡安全报平安 (于 {log.time})</span>
                        </div>
                      </div>
                    );
                  }

                  return null;
                })}
            </main>

            {/* Bottom Keyboard message writing deck (Contained locally inside simulator) */}
            <div className="absolute bottom-0 left-0 w-full bg-white/95 backdrop-blur-md border-t border-gray-100 p-3 pb-6 flex gap-2 items-center z-40 shadow-[0_-4px_24px_rgba(0,106,101,0.04)] justify-between">
              <button 
                onClick={() => alert('已开启子女端即时高保真语音对讲录制功能...在真机中长按对讲。')}
                className="w-10 h-10 shrink-0 bg-[#e7f5f2] hover:bg-emerald-100 text-[#006a65] rounded-xl flex items-center justify-center font-bold outline-none transition"
              >
                <Mic className="w-4.5 h-4.5" />
              </button>
              
              <input 
                type="text" 
                placeholder="给张爷爷发送爱心提醒与留言..." 
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(replyText)}
                className="flex-1 bg-gray-50 border border-gray-255/40 rounded-xl px-4 h-10 text-xs focus:bg-white focus:border-[#006a65] outline-none font-bold"
              />

              <button 
                onClick={() => handleSendMessage(replyText)}
                className="w-10 h-10 shrink-0 bg-[#006a65] text-white rounded-xl flex items-center justify-center shadow-md active:scale-95 transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* -------------------- VIEW 7: APP SETTINGS CENTER -------------------- */}
        {view === 'settings' && (
          <div className="flex-1 flex flex-col animate-fade-in min-h-0">
            <header className="flex items-center px-4 h-16 bg-white border-b border-gray-100 shrink-0 sticky top-0 z-10">
              <button
                onClick={() => setView('me')}
                className="w-9 h-9 flex items-center justify-center hover:bg-gray-50 text-gray-700 rounded-full"
                aria-label="返回看护中心"
              >
                <ChevronLeft className="w-5.5 h-5.5" />
              </button>
              <h1 className="text-[15px] font-extrabold text-gray-900 flex-1 text-center pr-9">设置</h1>
            </header>

            <main className="flex-1 overflow-y-auto px-5 py-5 space-y-4 no-scrollbar">
              <section className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm space-y-4">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => childAvatarInputRef.current?.click()}
                    className="w-18 h-18 rounded-full relative overflow-hidden border-2 border-emerald-100 shadow-sm shrink-0 active:scale-95"
                    aria-label="更换子女端头像"
                  >
                    <img src={childAvatar} alt="守护人头像" className="w-full h-full object-cover" />
                    <span className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#006a65] text-white flex items-center justify-center border-2 border-white">
                      <Camera className="w-3.5 h-3.5" />
                    </span>
                  </button>
                  <input
                    ref={childAvatarInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      if (file.size > 2 * 1024 * 1024) {
                        alert('请选择小于 2MB 的图片');
                        event.target.value = '';
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => setChildAvatar(String(reader.result));
                      reader.readAsDataURL(file);
                    }}
                  />
                  <div>
                    <h2 className="text-sm font-extrabold text-gray-900">账号与个人资料</h2>
                    <p className="text-[10px] text-gray-400 font-bold mt-0.5">点击头像从相册更换</p>
                  </div>
                </div>

                <label className="block space-y-1">
                  <span className="text-[10px] font-bold text-gray-400">姓名</span>
                  <input
                    value={draftChildName}
                    onChange={(event) => setDraftChildName(event.target.value)}
                    maxLength={12}
                    className="w-full h-11 px-3.5 rounded-xl bg-gray-50 border border-gray-200 text-xs font-bold outline-none focus:bg-white focus:border-[#006a65]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[10px] font-bold text-gray-400">登录手机号</span>
                  <div className="w-full h-11 px-3.5 rounded-xl bg-gray-50 border border-gray-200 flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[#006a65]" />
                    <input
                      value={draftChildPhone}
                      onChange={(event) => setDraftChildPhone(event.target.value)}
                      inputMode="numeric"
                      maxLength={11}
                      className="flex-1 bg-transparent text-xs font-bold outline-none"
                    />
                  </div>
                </label>

                <button
                  type="button"
                  onClick={() => setChildLoginProtection(!childLoginProtection)}
                  className="w-full flex items-center gap-3 py-1 text-left"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <span className="text-xs font-extrabold text-gray-900 block">新设备登录保护</span>
                    <span className="text-[10px] text-gray-400 font-bold block mt-0.5">登录时验证短信和家庭身份</span>
                  </div>
                  <div className={`w-10 h-6 rounded-full p-0.5 transition ${childLoginProtection ? 'bg-[#006a65]' : 'bg-gray-200'}`}>
                    <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${childLoginProtection ? 'translate-x-4' : ''}`} />
                  </div>
                </button>

                <button
                  onClick={handleSaveChildAccount}
                  className="w-full h-11 bg-[#006a65] text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 active:scale-95"
                >
                  <CheckCircle className="w-4 h-4" />
                  保存账号资料
                </button>
              </section>

              <section className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                <SettingsEntry
                  icon={<Bell className="w-5 h-5" />}
                  title="消息通知与报警"
                  description="SOS、报平安、服药和围栏提醒"
                  onClick={() => setView('notification-settings')}
                />
                <SettingsEntry
                  icon={<Smartphone className="w-5 h-5" />}
                  title="守护设备管理"
                  description="查看老人平板、定位设备和绑定状态"
                  onClick={() => setView('device-management')}
                />
                <SettingsEntry
                  icon={<Shield className="w-5 h-5" />}
                  title="隐私与看护权限"
                  description="管理位置、同屏和协同守护权限"
                  onClick={() => setView('privacy-security')}
                />
                <SettingsEntry
                  icon={<Users className="w-5 h-5" />}
                  title="家庭成员与绑定"
                  description="邀请码、手机号绑定和家人备注"
                  onClick={() => setView('me')}
                />
                <SettingsEntry
                  icon={<HelpCircle className="w-5 h-5" />}
                  title="帮助与意见反馈"
                  description="使用说明、客服热线和问题反馈"
                  onClick={() => setView('help-feedback')}
                />
              </section>

              <button
                onClick={() => alert('您当前使用的是最新版 v1.2.0')}
                className="w-full bg-white rounded-2xl p-4 border border-gray-100 flex items-center justify-between text-left shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <RefreshCw className="w-5 h-5 text-[#006a65]" />
                  <div>
                    <span className="text-xs font-extrabold text-gray-900 block">检查更新</span>
                    <span className="text-[10px] text-gray-400 font-bold block mt-0.5">当前版本 v1.2.0</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300" />
              </button>

              <button
                onClick={onLogout}
                className="w-full h-12 bg-rose-50 border border-rose-100 text-rose-600 rounded-2xl text-xs font-black flex items-center justify-center gap-2 active:scale-95"
              >
                <LogOut className="w-4 h-4" />
                切换配对或退出登录
              </button>
            </main>
          </div>
        )}

        {/* -------------------- VIEW 8: DEVICE SETTINGS -------------------- */}
        {view === 'device-management' && (
          <div className="flex-1 flex flex-col animate-fade-in min-h-0">
            <header className="flex items-center px-4 h-16 bg-white border-b border-gray-100 shrink-0 sticky top-0 z-10">
              <button 
                onClick={() => setView('settings')} 
                className="w-9 h-9 flex items-center justify-center hover:bg-gray-50 text-gray-700 rounded-full"
              >
                <ChevronLeft className="w-5.5 h-5.5" />
              </button>
              <h1 className="text-[15px] font-extrabold text-[#191c1e] flex-1 text-center pr-9">设备状态监测</h1>
            </header>

            <main className="flex-1 overflow-y-auto px-5 py-5 space-y-4 no-scrollbar">
              
              <h3 className="text-[10px] font-black text-emerald-800 uppercase tracking-widest pl-1">配置关联设备（2）</h3>
              
              {/* Device 1 Card */}
              <div className="bg-white rounded-3xl p-4.5 border border-emerald-950/[0.015] shadow-sm flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#006a65] flex items-center justify-center shrink-0">
                  <Smartphone className="w-5.5 h-5.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-extrabold text-gray-900 leading-none">爸爸平板 (主控制台)</h4>
                  <p className="text-xs text-gray-400 mt-1.5 font-bold">华为 MatePad Pro 11</p>
                  <div className="flex items-center gap-1.5 mt-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] font-extrabold text-emerald-600">云安全网关在线</span>
                  </div>
                </div>
                <span className="text-[10px] bg-emerald-50 text-emerald-800 font-extrabold px-2.5 py-1 rounded-lg">
                  主关联
                </span>
              </div>

              {/* Device 2 Card */}
              <div className="bg-white rounded-3xl p-4.5 border border-emerald-950/[0.015] shadow-sm flex items-center gap-4">
                <div className="w-11 h-11 rounded-l text-gray-400 bg-gray-50 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5.5 h-5.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold text-gray-400 leading-none">随身智能防护胸牌</h4>
                  <p className="text-xs text-gray-300 mt-1.5 font-semibold">安声防丢定位 GPS-v3</p>
                  <div className="flex items-center gap-1.5 mt-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-gray-300" />
                    <span className="text-[10px] text-gray-400">目前未使用暂挂起</span>
                  </div>
                </div>
                <span className="text-[10px] bg-gray-100 text-gray-400 px-2.5 py-1 rounded-lg">
                  未挂接
                </span>
              </div>

              {/* Add New Device buttons */}
              <button 
                onClick={() => alert('已激活摄像头！扫描长辈随身设备或安声平板屏幕的认证安全二维码，可立刻接入绑定。')}
                className="w-full h-12 border-2 border-dashed border-gray-200 hover:border-emerald-500 rounded-2xl text-xs font-black text-[#006a65] hover:bg-gray-50 flex items-center justify-center gap-1.5 active:scale-95 transition-all outline-none"
              >
                + 通过扫码家庭端绑定新设备
              </button>

            </main>
          </div>
        )}

        {/* -------------------- VIEW 8: NOTIFICATION CONTROLS -------------------- */}
        {view === 'notification-settings' && (
          <div className="flex-1 flex flex-col animate-fade-in min-h-0">
            <header className="flex items-center px-4 h-16 bg-white border-b border-gray-100 shrink-0 sticky top-0 z-10 animate-fade-in">
              <button 
                onClick={() => setView('settings')} 
                className="w-9 h-9 flex items-center justify-center hover:bg-gray-50 text-gray-700 rounded-full"
              >
                <ChevronLeft className="w-5.5 h-5.5" />
              </button>
              <h1 className="text-[15px] font-extrabold text-[#191c1e] flex-1 text-center pr-9">消息推送与响铃管理</h1>
            </header>

            <main className="flex-1 overflow-y-auto px-5 py-5 space-y-4 no-scrollbar">
              
              <div className="space-y-1">
                <p className="text-xs text-gray-400 font-bold leading-normal">
                  请按需配置报警通告发送，推荐全部开启，确保老人在洗手间久蹲或夜间离床报警时即得高频警示。
                </p>
              </div>

              {/* Switches list container */}
              <div className="space-y-3.5">
                
                {/* Switch Item 1: SOS alerts */}
                <div 
                  onClick={() => setSosAlertEnabled(!sosAlertEnabled)}
                  className="bg-white rounded-3xl p-4 border border-emerald-950/[0.01] shadow-sm flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all"
                >
                  <div className="flex gap-3.5 items-start flex-1 text-left pr-4">
                    <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs.5 font-extrabold text-gray-900 leading-snug">SOS 高亮紧急外呼蜂鸣</h4>
                      <p className="text-[10px] text-gray-400 mt-1 font-bold leading-normal">
                        老人按下大红紧急报警或手环侦测到不适时，手机极高音量振动且外呼直连。
                      </p>
                    </div>
                  </div>
                  <div className={`w-11 h-6.5 rounded-full px-0.5 flex items-center transition-all shrink-0 ${
                    sosAlertEnabled ? 'bg-[#006a65]' : 'bg-gray-200'
                  }`}>
                    <div className={`w-5.5 h-5.5 rounded-full bg-white shadow-md transform transition-transform ${sosAlertEnabled ? 'translate-x-4.5' : 'translate-x-0'}`} />
                  </div>
                </div>

                {/* Switch Item 2: Health updates */}
                <div 
                  onClick={() => setHealthAlertEnabled(!healthAlertEnabled)}
                  className="bg-white rounded-3xl p-4 border border-emerald-950/[0.01] shadow-sm flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all"
                >
                  <div className="flex gap-3.5 items-start flex-1 text-left pr-4">
                    <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                      <Heart className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs.5 font-extrabold text-gray-900 leading-snug">起居服药提醒自动确认</h4>
                      <p className="text-[10px] text-gray-400 mt-1 font-bold leading-normal">
                        自动抓取长辈是否在晨起或睡前按时确认吃药，完成时给家属报信。
                      </p>
                    </div>
                  </div>
                  <div className={`w-11 h-6.5 rounded-full px-0.5 flex items-center transition-all shrink-0 ${
                    healthAlertEnabled ? 'bg-[#006a65]' : 'bg-gray-200'
                  }`}>
                    <div className={`w-5.5 h-5.5 rounded-full bg-white shadow-md transform transition-transform ${healthAlertEnabled ? 'translate-x-4.5' : 'translate-x-0'}`} />
                  </div>
                </div>

                {/* Switch Item 3: location checkin notification */}
                <div 
                  onClick={() => setSafeCheckEnabled(!safeCheckEnabled)}
                  className="bg-white rounded-3xl p-4 border border-emerald-950/[0.01] shadow-sm flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all"
                >
                  <div className="flex gap-3.5 items-start flex-1 text-left pr-4">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs.5 font-extrabold text-gray-900 leading-snug">进出安全网闸电子围栏报警</h4>
                      <p className="text-[10px] text-gray-400 mt-1 font-bold leading-normal">
                        利用长辈手环，在其离开社区（半径2公里）时自动向监护人群内发挂记预警。
                      </p>
                    </div>
                  </div>
                  <div className={`w-11 h-6.5 rounded-full px-0.5 flex items-center transition-all shrink-0 ${
                    safeCheckEnabled ? 'bg-[#006a65]' : 'bg-gray-200'
                  }`}>
                    <div className={`w-5.5 h-5.5 rounded-full bg-white shadow-md transform transition-transform ${safeCheckEnabled ? 'translate-x-4.5' : 'translate-x-0'}`} />
                  </div>
                </div>

                {/* Switch Item 4: System updates notice */}
                <div 
                  onClick={() => setSystemUpdateEnabled(!systemUpdateEnabled)}
                  className="bg-white rounded-3xl p-4 border border-emerald-950/[0.01] shadow-sm flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all"
                >
                  <div className="flex gap-3.5 items-start flex-1 text-left pr-4">
                    <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                      <Settings className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs.5 font-extrabold text-gray-900 leading-snug">安声云端升级与防跌倒算法通报</h4>
                      <p className="text-[10px] text-gray-400 mt-1 font-bold leading-normal">
                        接收系统最新的跌倒雷达检测和社区居家关爱志愿帮扶排期同步信息。
                      </p>
                    </div>
                  </div>
                  <div className={`w-11 h-6.5 rounded-full px-0.5 flex items-center transition-all shrink-0 ${
                    systemUpdateEnabled ? 'bg-[#006a65]' : 'bg-gray-200'
                  }`}>
                    <div className={`w-5.5 h-5.5 rounded-full bg-white shadow-md transform transition-transform ${systemUpdateEnabled ? 'translate-x-4.5' : 'translate-x-0'}`} />
                  </div>
                </div>

              </div>

            </main>
          </div>
        )}

        {/* -------------------- VIEW 9: PRIVACY & SECURITY -------------------- */}
        {view === 'privacy-security' && (
          <div className="flex-1 flex flex-col animate-fade-in min-h-0">
            <header className="flex items-center px-4 h-16 bg-white border-b border-gray-100 shrink-0 sticky top-0 z-10">
              <button 
                onClick={() => setView('settings')} 
                className="w-9 h-9 flex items-center justify-center hover:bg-gray-50 text-gray-700 rounded-full"
              >
                <ChevronLeft className="w-5.5 h-5.5" />
              </button>
              <h1 className="text-[15px] font-extrabold text-[#191c1e] flex-1 text-center pr-9">看护规则与隐私保护</h1>
            </header>

            <main className="flex-1 overflow-y-auto px-5 py-5 space-y-5 no-scrollbar">
              
              <p className="text-xs text-gray-400 font-bold leading-normal pl-1">
                管理家人及社区协同守护人员查看老人位置、留言和打卡状态的安全权限。
              </p>

              <div className="space-y-3">
                <button 
                  onClick={() => alert('当前已允许协同人查看打卡清单。')}
                  className="w-full text-left bg-white p-4.5 rounded-2xl border border-gray-100 flex justify-between items-center outline-none shadow-sm hover:bg-emerald-50/10 cursor-pointer"
                >
                  <div>
                    <h4 className="text-xs.5 font-bold text-gray-900">协同看护共享等级</h4>
                    <span className="text-[10px] text-gray-400 block mt-1 font-bold">控制二儿、大姐等成员谁可远程干预设定打卡</span>
                  </div>
                  <ChevronRight className="w-4.5 h-4.5 text-gray-400" />
                </button>

                <button 
                  onClick={() => alert('已开启动态加密防窃机制。')}
                  className="w-full text-left bg-white p-4.5 rounded-2xl border border-gray-100 flex justify-between items-center outline-none shadow-sm hover:bg-emerald-50/10 cursor-pointer"
                >
                  <div>
                    <h4 className="text-xs.5 font-bold text-gray-900">双向多方物理网闸授权</h4>
                    <span className="text-[10px] text-gray-400 block mt-1 font-bold">老人发起SOS警报外的非打卡GPS绝对保密规则</span>
                  </div>
                  <ChevronRight className="w-4.5 h-4.5 text-gray-400" />
                </button>

                <button 
                  onClick={() => alert('已成功拦截214起欺诈号码和虚假推销电话！')}
                  className="w-full text-left bg-white p-4.5 rounded-2xl border border-gray-100 flex justify-between items-center outline-none shadow-sm hover:bg-emerald-50/10 cursor-pointer"
                >
                  <div>
                    <h4 className="text-xs.5 font-bold text-gray-900">AI防老电信反欺诈拦截机制</h4>
                    <span className="text-[10px] text-gray-400 block mt-1 font-bold">后台协同拦截可疑老弱养生讲座等诱导欺骗来电</span>
                  </div>
                  <ChevronRight className="w-4.5 h-4.5 text-gray-400" />
                </button>
              </div>

              <div className="p-4 bg-emerald-50 rounded-2xl flex items-start gap-2.5 border border-emerald-100/50">
                <Info className="w-4.5 h-4.5 text-emerald-800 shrink-0 mt-0.5" />
                <p className="text-[10.5px] text-emerald-900 leading-relaxed">
                  安声（An Sheng）严密护航老人的地理与生理健康敏感数据安全，绝对不对外共享或泄露任何起居细节，确保居家享老隐秘。
                </p>
              </div>

            </main>
          </div>
        )}

        {/* -------------------- VIEW 10: ADD FAMILY MEMBER -------------------- */}
        {view === 'add-family' && (
          <div className="flex-1 flex flex-col animate-fade-in min-h-0">
            <header className="flex items-center px-4 h-16 bg-white border-b border-gray-100 shrink-0 sticky top-0 z-10">
              <button 
                onClick={() => setView('me')} 
                className="w-9 h-9 flex items-center justify-center hover:bg-gray-50 text-gray-700 rounded-full"
              >
                <ChevronLeft className="w-5.5 h-5.5" />
              </button>
              <h1 className="text-[15px] font-extrabold text-gray-900 flex-1 text-center pr-9">邀请添加守护协同人</h1>
            </header>

            <main className="flex-1 overflow-y-auto px-5 py-5 space-y-4.5 no-scrollbar">
              
              <form onSubmit={handleSendFamilyInvite} className="space-y-5">
                
                <div className="bg-orange-50 border border-orange-100 p-4 rounded-2xl flex items-start gap-2.5">
                  <Info className="w-4.5 h-4.5 text-orange-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-orange-950 leading-relaxed font-bold">
                    邀请其他子女或附近邻居、志愿护工共同绑定后，大家将协同接收到因不适或者漏签触发的安全追查通知。
                  </p>
                </div>

                <div className="space-y-1 text-left">
                  <label className="text-[10px] font-bold text-gray-400 block uppercase tracking-wider">要添加的家人手机号码</label>
                  <div className="relative flex items-center w-full">
                    <Smartphone className="absolute left-3.5 text-gray-400 w-4.5 h-4.5" />
                    <input 
                      type="tel" 
                      placeholder="请输入正确的 11 位受邀人电话..." 
                      value={addPhone}
                      onChange={(e) => setAddPhone(e.target.value)}
                      className="w-full h-11.5 pl-10.5 pr-24 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:border-[#006a65] outline-none font-extrabold"
                    />
                    <button 
                      type="button" 
                      onClick={() => alert('请调用主屏对准欲参与协同子女端我的面板二维码扫一扫直接秒级绑定！')}
                      className="absolute right-2 px-3 h-8 bg-white border border-gray-200 text-gray-700 rounded-lg text-[9px] font-bold shadow-sm"
                    >
                      扫码录入
                    </button>
                  </div>
                </div>

                {/* Relationship Chips selection panel */}
                <div className="space-y-2 text-left">
                  <label className="text-[10px] font-extrabold text-gray-400 block uppercase tracking-wider">选择建立的直系关怀称呼</label>
                  <div className="flex flex-wrap gap-2">
                    {['二儿子', '大女儿', '外孙', '邻里志愿者', '社区社工'].map((rel) => {
                      const isSelected = relationshipType === rel;
                      return (
                        <button 
                          key={rel}
                          type="button"
                          onClick={() => setRelationshipType(rel)}
                          className={`px-3.5 py-1.5 border rounded-xl text-xs font-bold transition-all ${
                            isSelected 
                              ? 'bg-[#006a65] border-[#006a65] text-white shadow-sm' 
                              : 'bg-white border-gray-200 text-gray-650 hover:bg-gray-50'
                          }`}
                        >
                          {rel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full h-12 bg-[#006a65] text-white font-bold rounded-2xl text-xs active:scale-95 transition-all shadow-md flex items-center justify-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  发送挂起并发送看护邀请通知
                </button>

              </form>

            </main>
          </div>
        )}

        {/* -------------------- VIEW 11: HELP & FEEDBACK -------------------- */}
        {view === 'help-feedback' && (
          <div className="flex-1 flex flex-col animate-fade-in min-h-0">
            <header className="flex items-center px-4 h-16 bg-white border-b border-gray-100 shrink-0 sticky top-0 z-10 animate-fade-in">
              <button 
                onClick={() => setView('settings')} 
                className="w-9 h-9 flex items-center justify-center hover:bg-gray-50 text-gray-700 rounded-full"
              >
                <ChevronLeft className="w-5.5 h-5.5" />
              </button>
              <h1 className="text-[15px] font-extrabold text-[#191c1e] flex-1 text-center pr-9">安声守护 · 使用指南</h1>
            </header>

            <main className="flex-1 overflow-y-auto px-5 py-5 space-y-5 no-scrollbar">
              
              {/* Question list (collapsible simulation) */}
              <section className="space-y-3">
                <h3 className="text-[10px] font-black text-emerald-800 uppercase tracking-widest pl-1">常见问题解答</h3>
                
                <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-4 space-y-4">
                  <div className="pb-3 border-b border-gray-50">
                    <p className="font-bold text-xs text-gray-900 flex items-center gap-1 text-[#006a65]">
                      <Info className="w-4 h-4" /> 1. 长辈端打卡列表如何建立？
                    </p>
                    <p className="text-xs text-gray-500 mt-1 font-medium pl-5 leading-normal">
                      打开子女端-提醒管理板并添加。成功配置后，提醒会实时同步到张爷爷的老人端，并伴随有声提醒。
                    </p>
                  </div>
                  
                  <div className="pb-3 border-b border-gray-50">
                    <p className="font-bold text-xs text-gray-900 flex items-center gap-1 text-[#006a65]">
                      <Info className="w-4 h-4" /> 2. 什么是“漏平安外呼”追呼系统？
                    </p>
                    <p className="text-xs text-gray-500 mt-1 font-medium pl-5 leading-normal">
                      若平时老人习惯在 09:00 进行爱心签到打卡，若今日因睡懒觉或出门未能点击，系统将自动发起语音督促播报。若连续三次追呼无响应，本端将蜂鸣并闪烁SOS报警。
                    </p>
                  </div>
                  
                  <div>
                    <p className="font-bold text-xs text-gray-900 flex items-center gap-1 text-[#006a65]">
                      <Info className="w-4 h-4" /> 3. 音视屏幕投写画笔协助要如何操作？
                    </p>
                    <p className="text-xs text-gray-500 mt-1 font-medium pl-5 leading-normal">
                      只需在“投屏协作”菜单中发起，老人平板将发出温润亲切女提示“大宝正在申请同屏连线为您指引手机噢”。老人点击同意后，您将在该屏幕画出蓝色虚线，引导其指触目标。
                    </p>
                  </div>
                </div>
              </section>

              {/* Instant feedback form */}
              <section className="space-y-2.5">
                <h3 className="text-[10px] font-black text-emerald-800 uppercase tracking-widest pl-1">随时给研发团队反馈</h3>
                <div className="bg-white rounded-3xl border border-gray-100 p-4 space-y-3 shadow-sm">
                  <textarea 
                    placeholder="请输入您在使用或陪同父母长辈摸索时，感知到的任何不便，安声团队的伙伴将实时倾听解决建议..."
                    className="w-full h-24 border border-gray-200 rounded-2xl p-3 text-xs outline-none focus:border-[#006a65] resize-none font-bold"
                  />
                  <div className="flex justify-end">
                    <button 
                      onClick={() => {
                        alert('您的暖心反馈已实时投射至研发伙伴后台！安声将持续为千家万户的健康享老护航。');
                        setView('me');
                      }}
                      className="bg-[#006a65] text-white px-5.5 py-2 font-bold rounded-xl text-xs active:scale-95 shadow transition"
                    >
                      安全提交建议
                    </button>
                  </div>
                </div>
              </section>

            </main>
          </div>
        )}

        {incomingSosResolved && (
          <div className="absolute inset-0 z-[210] bg-gradient-to-b from-emerald-500 to-emerald-800 text-white overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.28),transparent_45%)]" />
            <div className="relative h-full flex flex-col items-center justify-center px-6 text-center">
              <div className="relative">
                <span className="absolute inset-[-18px] rounded-full bg-white/20 animate-ping" />
                <div className="relative w-28 h-28 rounded-full bg-white text-emerald-600 flex items-center justify-center shadow-2xl">
                  <CheckCircle className="w-16 h-16" />
                </div>
              </div>
              <p className="text-sm font-black text-emerald-100 mt-8 tracking-widest">SOS 报警已解除</p>
              <h2 className="text-3xl font-black mt-2">{targetParentName}已确认安全</h2>
              <p className="text-base font-bold text-emerald-50 leading-relaxed mt-4">
                长辈本人于 {incomingSosResolved.time || '刚刚'} 确认当前安全，紧急外呼、响铃和振动已停止。
              </p>

              <div className="w-full mt-8 bg-white/15 border border-white/20 rounded-3xl p-4 text-left backdrop-blur-sm">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white shrink-0">
                    <img src={targetParentAvatar} alt={`${targetParentName}头像`} className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <span className="text-sm font-black block">安全确认已同步</span>
                    <span className="text-xs font-bold text-emerald-100 block mt-1">
                      {incomingSosResolved.details}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIncomingSosResolved(null);
                  setView('home');
                }}
                className="w-full h-14 mt-8 bg-white text-emerald-800 rounded-2xl text-base font-black shadow-2xl active:scale-95"
              >
                我知道了，返回守护首页
              </button>
            </div>
          </div>
        )}

        {incomingSosAlert && !incomingSosResolved && (
          <div className="absolute inset-0 z-[200] bg-[#7f1010] text-white overflow-hidden sos-alert-flash">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#ef4444_0%,#b91c1c_42%,#660b0b_100%)] opacity-95" />
            <div className="absolute -top-16 -right-14 w-56 h-56 rounded-full border-[28px] border-white/10 sos-alert-ring" />
            <div className="absolute -bottom-20 -left-16 w-64 h-64 rounded-full border-[34px] border-white/10 sos-alert-ring [animation-delay:0.5s]" />

            <div className="relative h-full flex flex-col px-5 pt-8 pb-7">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-black tracking-widest">
                  最高优先级 · SOS
                </span>
                <span className="text-xs font-black text-red-100 animate-pulse">
                  紧急外呼正在响铃
                </span>
              </div>

              <div className="flex-1 flex flex-col items-center justify-center text-center">
                <div className="relative mb-5">
                  <span className="absolute inset-[-18px] rounded-full bg-white/20 animate-ping" />
                  <span className="absolute inset-[-8px] rounded-full border-4 border-white/30 animate-pulse" />
                  <div className="relative w-28 h-28 rounded-full overflow-hidden border-4 border-white shadow-2xl bg-white">
                    <img src={targetParentAvatar} alt={`${targetParentName}头像`} className="w-full h-full object-cover" />
                  </div>
                  <div className="absolute -right-2 -bottom-1 w-12 h-12 rounded-full bg-white text-red-600 flex items-center justify-center border-4 border-red-500 shadow-xl">
                    <ShieldAlert className="w-7 h-7" />
                  </div>
                </div>

                <p className="text-sm font-black text-red-100 tracking-wider">长辈发起紧急求助</p>
                <h2 className="text-3xl font-black mt-1.5 drop-shadow-lg">{targetParentName}</h2>
                <p className="text-base font-bold text-white/90 mt-2">
                  {incomingSosAlert.time || '刚刚'} · 请立即联系确认安全
                </p>

                <div className="w-full mt-6 bg-black/20 border border-white/20 rounded-3xl p-4 text-left backdrop-blur-sm">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-yellow-300 shrink-0" />
                    <div>
                      <span className="text-[10px] font-bold text-red-100 block">实时定位已共享</span>
                      <span className="text-sm font-black block mt-0.5">北京市朝阳区 · 家中</span>
                    </div>
                  </div>
                  <p className="text-[10px] text-red-100/90 font-bold leading-relaxed mt-3">
                    {incomingSosAlert.details}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <a
                  href={`tel:${elderProfile?.phone || savedElderProfile?.phone || '13812345678'}`}
                  className="w-full h-14 bg-white text-red-700 rounded-2xl text-base font-black flex items-center justify-center gap-2 shadow-2xl active:scale-95"
                >
                  <Phone className="w-5 h-5 fill-red-100" />
                  立即拨打长辈电话
                </a>
                <button
                  onClick={() => {
                    setIncomingSosAlert(null);
                    setView('home');
                    alert('已打开长辈实时位置：首页定位卡持续显示当前位置。');
                  }}
                  className="w-full h-12 bg-yellow-300 text-red-950 rounded-2xl text-sm font-black flex items-center justify-center gap-2 active:scale-95"
                >
                  <MapPin className="w-5 h-5" />
                  查看实时位置
                </button>
                <button
                  onClick={() => setIncomingSosAlert(null)}
                  className="w-full h-11 bg-black/20 border border-white/25 text-white rounded-2xl text-xs font-black flex items-center justify-center gap-2 active:scale-95"
                >
                  <CheckCircle className="w-4 h-4" />
                  我已联系，暂停本机响铃
                </button>
              </div>
            </div>
          </div>
        )}

        {incomingSafeLog && !incomingSosAlert && (
          <div className="absolute top-4 left-4 right-4 z-[125] bg-white border-2 border-emerald-300 rounded-3xl shadow-2xl p-4 animate-fade-in">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-black text-emerald-950">
                    {targetParentLabel}已报平安
                  </span>
                  <button
                    onClick={() => setIncomingSafeLog(null)}
                    className="w-7 h-7 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center active:scale-95"
                    aria-label="关闭平安提醒"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm font-bold text-gray-700 leading-relaxed mt-1.5">
                  {incomingSafeLog.details}
                </p>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-[10px] font-bold text-gray-400">
                    {incomingSafeLog.time || '刚刚收到'}
                  </span>
                  <button
                    onClick={() => {
                      setIncomingSafeLog(null);
                      setView('peace-records');
                    }}
                    className="px-4 h-9 bg-emerald-600 text-white rounded-xl text-xs font-black active:scale-95"
                  >
                    查看平安记录
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {incomingHealthCompletion && !incomingSosAlert && !incomingSosResolved && (
          <div className="absolute top-4 left-4 right-4 z-[130] bg-white border-2 border-orange-300 rounded-3xl shadow-2xl p-4 animate-fade-in">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                <Heart className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-black text-orange-950">
                    {targetParentLabel}完成了一项健康任务
                  </span>
                  <button
                    onClick={() => setIncomingHealthCompletion(null)}
                    className="w-7 h-7 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center active:scale-95"
                    aria-label="关闭健康任务提醒"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm font-black text-gray-800 leading-relaxed mt-2">
                  {incomingHealthCompletion.messageText || incomingHealthCompletion.details}
                </p>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-[10px] font-bold text-gray-400">
                    {incomingHealthCompletion.time || '刚刚完成'}
                  </span>
                  <button
                    onClick={() => {
                      setIncomingHealthCompletion(null);
                      setView('health-reminders');
                    }}
                    className="px-4 h-9 bg-orange-500 text-white rounded-xl text-xs font-black active:scale-95"
                  >
                    查看健康计划
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {incomingElderMessage && !incomingSafeLog && !incomingSosAlert && !incomingHealthCompletion && (
          <div className="absolute top-4 left-4 right-4 z-[120] bg-white border-2 border-amber-300 rounded-3xl shadow-2xl p-4 animate-fade-in">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-full bg-amber-100 flex items-center justify-center text-xl shrink-0">
                👴🏻
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-black text-amber-950">
                    收到{incomingElderMessage.senderName || '长辈'}的新留言
                  </span>
                  <button
                    onClick={() => setIncomingElderMessage(null)}
                    className="w-7 h-7 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center active:scale-95"
                    aria-label="关闭留言提醒"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm font-black text-gray-800 leading-relaxed mt-2">
                  {incomingElderMessage.messageText || incomingElderMessage.details}
                </p>
                <button
                  onClick={() => {
                    setIncomingElderMessage(null);
                    setView('latest-messages');
                  }}
                  className="w-full h-9 mt-3 bg-amber-500 text-white rounded-xl text-xs font-black active:scale-95"
                >
                  查看留言并回复
                </button>
              </div>
            </div>
          </div>
        )}

        {/* -------------------- NAV: FOOTER BOTH TABS (Mobile preview center navigation) -------------------- */}
        {(view === 'home' || view === 'me') && (
          <nav className="absolute bottom-0 left-0 w-full z-40 bg-white border-t border-gray-100/90 h-18 flex justify-around items-center px-4 pb-1 shadow-[0_-5px_22px_rgba(0,0,0,0.02)] shrink-0">
            {/* Nav Home Tab */}
            <button 
              onClick={() => {
                setView('home');
                setBottomTab('home');
              }}
              className={`flex flex-col items-center justify-center w-20 h-full transition outline-none cursor-pointer ${
                bottomTab === 'home' ? 'text-[#006a65] scale-105' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              <div className="flex items-center justify-center">
                <span className="text-xl">🏠</span>
              </div>
              <span className="text-[10px] font-black block mt-1 tracking-wider uppercase">守护首页</span>
            </button>

            {/* Nav Profile Tab */}
            <button 
              onClick={() => {
                setView('me');
                setBottomTab('me');
              }}
              className={`flex flex-col items-center justify-center w-20 h-full transition outline-none cursor-pointer ${
                bottomTab === 'me' ? 'text-[#006a65] scale-105' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              <div className="flex items-center justify-center">
                <span className="text-xl font-bold">👤</span>
              </div>
              <span className="text-[10px] font-black block mt-1 tracking-wider uppercase">看护中心</span>
            </button>
          </nav>
        )}

      </div>
    </div>
  );
}

function SettingsEntry({
  icon,
  title,
  description,
  onClick
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full px-4 py-3.5 flex items-center gap-3 text-left border-b border-gray-50 last:border-b-0 active:bg-emerald-50/50"
    >
      <span className="w-10 h-10 rounded-xl bg-emerald-50 text-[#006a65] flex items-center justify-center shrink-0">
        {icon}
      </span>
      <span className="flex-1 min-w-0">
        <span className="text-xs font-extrabold text-gray-900 block">{title}</span>
        <span className="text-[10px] text-gray-400 font-bold block mt-0.5">{description}</span>
      </span>
      <ChevronRight className="w-4 h-4 text-gray-300 shrink-0" />
    </button>
  );
}
