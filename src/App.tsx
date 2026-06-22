import { useState, useEffect, useRef } from 'react';
import Splash from './components/Splash';
import DualLaunchIntro from './components/DualLaunchIntro';
import RoleSelection from './components/RoleSelection';
import Login from './components/Login';
import ElderHome from './components/ElderHome';
import ReportSafe from './components/ReportSafe';
import SafeSuccess from './components/SafeSuccess';
import DiscomfortReport from './components/DiscomfortReport';
import SayPhrase from './components/SayPhrase';
import AssistanceScreen from './components/AssistanceScreen';
import ContactsList from './components/ContactsList';
import AddFamilyMember from './components/AddFamilyMember';
import DailyHealth from './components/DailyHealth';
import PeaceRecords from './components/PeaceRecords';
import SosScreen from './components/SosScreen';
import ElderAccountSettings from './components/ElderAccountSettings';
import ChildPortal from './components/ChildPortal';
import SimulatedHomeScreen from './components/SimulatedHomeScreen';
import PhoneViewport from './components/PhoneViewport';
import DraggableAssistBubble from './components/DraggableAssistBubble';
import { ElderUiState, StatusLog, User, ViewportScrollState } from './types';
import { DbHelper } from './lib/db';
import {
  DEMO_CHILD_AVATAR,
  DEMO_CHILD_NAME,
  DEMO_CHILD_PHONE,
  DEMO_CHILD_UID,
} from './lib/demoIdentity';

type AppStep = 
  | 'splash' 
  | 'role-selection' 
  | 'login' 
  | 'elder-home' 
  | 'report-safe' 
  | 'safe-success' 
  | 'discomfort-report' 
  | 'say-phrase' 
  | 'assistance-screen' 
  | 'contacts-list' 
  | 'add-member' 
  | 'daily-health' 
  | 'peace-records' 
  | 'sos-screen'
  | 'elder-account-settings'
  | 'child-portal'
  | 'elder-launcher';

type DualDeviceFlow = {
  stage: 'role-selection' | 'login' | 'ready';
  role: 'elder' | 'child' | null;
};

const simulatedElder: User = {
  uid: 'elder_sim_uid',
  name: '张贵生',
  role: 'elder',
  phone: '13812345678',
  avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDZ6haFiXZPhtxz5xt8NZ8ta_6KXXbFAZHF5w5E5V9UADjO_FRW3SWBRMTWXmE0JXfjbad-dFwW9SAav0mlNTLhjei7JtjTCuGrLLsHxSrwnZLi0lUhtihdxm8JUjySF4RwajjGLlCqusqH8EyXyrm7CLCpwMg5CnqOqX0wbuxORB2ff1vtfaIOYo9cvbSEAJrukaDtCX1EJuprs3wA6yz_exs-0Y7CLYcLp0asEtds1hjiHavQvgT8n5PUHAtFYdZDPdtqFP1Ju75d1OA'
};

const simulatedChild: User = {
  uid: DEMO_CHILD_UID,
  name: DEMO_CHILD_NAME,
  role: 'child',
  phone: DEMO_CHILD_PHONE,
  avatar: DEMO_CHILD_AVATAR,
};

export default function App() {
  const [step, setStep] = useState<AppStep>('splash');
  const [role, setRole] = useState<'elder' | 'child'>('elder');
  const [user, setUser] = useState<User | null>(null);
  const [demoElderUser, setDemoElderUser] = useState<User>(() => {
    try {
      return JSON.parse(localStorage.getItem('ansheng_demo_elder_profile') || 'null') || simulatedElder;
    } catch {
      return simulatedElder;
    }
  });
  const [demoChildUser, setDemoChildUser] = useState<User>(simulatedChild);
  const [fontSize, setFontSize] = useState<number>(2); // font slider index: 0(小) 4(大)
  const [isDualMode, setIsDualMode] = useState<boolean>(true);
  const [dualLeftFlow, setDualLeftFlow] = useState<DualDeviceFlow>(() => {
    const activeSos =
      localStorage.getItem('ansheng_active_sos_elder_sim_uid') === 'true';
    return activeSos
      ? { stage: 'ready', role: 'elder' }
      : { stage: 'role-selection', role: null };
  });
  const [dualRightFlow, setDualRightFlow] = useState<DualDeviceFlow>(() => {
    const activeSos =
      localStorage.getItem('ansheng_active_sos_elder_sim_uid') === 'true';
    return activeSos
      ? { stage: 'ready', role: 'child' }
      : { stage: 'role-selection', role: null };
  });
  const [dualElderLoggedIn, setDualElderLoggedIn] = useState<boolean>(
    () => localStorage.getItem('ansheng_active_sos_elder_sim_uid') === 'true',
  );
  const [dualChildLoggedIn, setDualChildLoggedIn] = useState<boolean>(
    () => localStorage.getItem('ansheng_active_sos_elder_sim_uid') === 'true',
  );
  const [isAssistPopupExpanded, setIsAssistPopupExpanded] = useState<boolean>(false);
  
  // Interactive screen cooperation state variables
  const [laserPointer, setLaserPointer] = useState<{ x: number; y: number; active: boolean } | null>(null);
  const [voiceGuideText, setVoiceGuideText] = useState<string | null>(null);
  const childHomeCallbackRef = useRef<() => void>();
  const dualLeftChildHomeCallbackRef = useRef<() => void>();
  const dualRightChildHomeCallbackRef = useRef<() => void>();
  const [activeAssistRequest, setActiveAssistRequest] = useState<any>(null);
  const [isElderCooperationActive, setIsElderCooperationActive] = useState<boolean>(false);
  const lastLocalStepRef = useRef<string | null>(null);
  const [elderScrollState, setElderScrollState] = useState<ViewportScrollState | null>(null);
  const [elderUiState, setElderUiState] = useState<ElderUiState>({
    homeView: 'home',
    launcherPage: 0,
    launcherSubApp: 'none',
    soundEnabled: true,
    updatedAt: Date.now(),
  });
  const pendingScrollStateRef = useRef<ViewportScrollState | null>(null);
  const scrollSyncTimerRef = useRef<number | null>(null);
  const [elderReceivedMessages, setElderReceivedMessages] = useState<StatusLog[]>([]);
  const [incomingChildMessage, setIncomingChildMessage] = useState<StatusLog | null>(null);
  const [incomingHealthReminder, setIncomingHealthReminder] = useState<StatusLog | null>(null);
  const seenChildMessageIdsRef = useRef(new Set<string>());
  const seenHealthReminderIdsRef = useRef(new Set<string>());
  const messageListenerStartedAtRef = useRef(Date.now());
  const healthReminderListenerStartedAtRef = useRef(Date.now());

  const handleElderScrollSync = (scrollState: ViewportScrollState) => {
    setElderScrollState(scrollState);

    if (!activeAssistRequest || activeAssistRequest.status !== 'active') return;

    pendingScrollStateRef.current = scrollState;
    if (scrollSyncTimerRef.current !== null) return;

    scrollSyncTimerRef.current = window.setTimeout(() => {
      scrollSyncTimerRef.current = null;
      const pendingState = pendingScrollStateRef.current;
      pendingScrollStateRef.current = null;
      if (!pendingState || !activeAssistRequest) return;

      void DbHelper.updateAssistanceUiState(activeAssistRequest.id, {
        scrollState: pendingState,
      });
    }, 80);
  };

  useEffect(() => {
    return () => {
      if (scrollSyncTimerRef.current !== null) {
        window.clearTimeout(scrollSyncTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const unsubscribe = DbHelper.getStatusLogs('elder_sim_uid', (logs) => {
      const childMessages = logs
        .filter((log) =>
          log.type === 'voice' &&
          (
            log.senderRole === 'child' ||
            log.details.includes('给长辈留言')
          )
        )
        .sort(
          (a, b) =>
            DbHelper.getTimestampValue(b.timestamp) -
            DbHelper.getTimestampValue(a.timestamp)
        );

      setElderReceivedMessages(childMessages);

      const newMessage = childMessages.find((message) => {
        const timestamp = DbHelper.getTimestampValue(message.timestamp);
        return (
          !seenChildMessageIdsRef.current.has(message.id) &&
          timestamp >= messageListenerStartedAtRef.current - 1000
        );
      });

      childMessages.forEach((message) => {
        seenChildMessageIdsRef.current.add(message.id);
      });

      if (newMessage) {
        setIncomingChildMessage(newMessage);
      }

      const healthReminders = logs
        .filter((log) =>
          log.type === 'health' &&
          log.eventCode === 'health_task_created' &&
          log.senderRole === 'child'
        )
        .sort(
          (a, b) =>
            DbHelper.getTimestampValue(b.timestamp) -
            DbHelper.getTimestampValue(a.timestamp)
        );

      const newReminder = healthReminders.find((reminder) => {
        const timestamp = DbHelper.getTimestampValue(reminder.timestamp);
        return (
          !seenHealthReminderIdsRef.current.has(reminder.id) &&
          timestamp >= healthReminderListenerStartedAtRef.current - 1000
        );
      });

      healthReminders.forEach((reminder) => {
        seenHealthReminderIdsRef.current.add(reminder.id);
      });

      if (newReminder) {
        setIncomingHealthReminder(newReminder);
      }
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!incomingChildMessage) return;
    const timer = window.setTimeout(() => setIncomingChildMessage(null), 9000);
    return () => window.clearTimeout(timer);
  }, [incomingChildMessage]);

  useEffect(() => {
    if (!incomingHealthReminder) return;
    const timer = window.setTimeout(() => setIncomingHealthReminder(null), 10000);
    return () => window.clearTimeout(timer);
  }, [incomingHealthReminder]);

  useEffect(() => {
    const remoteUiState = activeAssistRequest?.elderUiState as ElderUiState | undefined;
    if (remoteUiState && remoteUiState.updatedAt > elderUiState.updatedAt) {
      setElderUiState((current) => ({
        ...current,
        ...remoteUiState,
      }));
    }
  }, [activeAssistRequest?.elderUiState, elderUiState.updatedAt]);

  useEffect(() => {
    if (
      role === 'child' &&
      activeAssistRequest?.status === 'active' &&
      typeof activeAssistRequest.fontSize === 'number' &&
      activeAssistRequest.fontSize !== fontSize
    ) {
      setFontSize(activeAssistRequest.fontSize);
    }
  }, [activeAssistRequest?.fontSize, activeAssistRequest?.status, fontSize, role]);

  const updateElderUiState = (
    patch: Partial<Omit<ElderUiState, 'updatedAt'>>,
  ) => {
    setElderUiState((current) => {
      const nextState: ElderUiState = {
        ...current,
        ...patch,
        updatedAt: Date.now(),
      };

      if (activeAssistRequest?.status === 'active') {
        void DbHelper.updateAssistanceUiState(activeAssistRequest.id, {
          elderUiState: nextState,
        });
      }

      return nextState;
    });
  };

  // Sync active assistance request for database updates
  useEffect(() => {
    const unsub = DbHelper.listenToActiveAssistance('elder_sim_uid', (req) => {
      setActiveAssistRequest(req);
    });
    return () => unsub();
  }, []);

  // Handle automatic transitions & real-time sync when screen sharing session starts/active
  useEffect(() => {
    if (localStorage.getItem('ansheng_active_sos_elder_sim_uid') === 'true') {
      if (step !== 'sos-screen') setStep('sos-screen');
      return;
    }

    if (activeAssistRequest && activeAssistRequest.status === 'active') {
      let targetStep = activeAssistRequest.currentStep || 'elder-home';
      // Normalize targetStep to prevent resetting back to splash/login/onboarding screens
      if (
        targetStep === 'splash' ||
        targetStep === 'role-selection' ||
        targetStep === 'login' ||
        targetStep === 'child-portal' ||
        targetStep === 'assistance-screen'
      ) {
        targetStep = 'elder-home';
      }

      // Ensure that once the DB status becomes active, the cooperation state matches
      setIsElderCooperationActive(prev => {
        if (!prev) return true;
        return prev;
      });

      // Clear the optimistic update lock once the database catches up to our local state change
      if (targetStep === lastLocalStepRef.current) {
        lastLocalStepRef.current = null;
      }

      // Only perform database-to-UI sync if we do NOT have any pending local optimistic state in-flight
      if (lastLocalStepRef.current === null) {
        if (
          step !== targetStep &&
          step !== 'role-selection' &&
          step !== 'login' &&
          step !== 'splash' &&
          step !== 'child-portal'
        ) {
          setStep(targetStep as AppStep);
        }
      }
    } else {
      setIsElderCooperationActive(prev => {
        if (prev) return false;
        return prev;
      });
      lastLocalStepRef.current = null;
    }
  }, [activeAssistRequest, step]);

  // Update active assistance UI metadata in database whenever step or font changes
  useEffect(() => {
    if (activeAssistRequest && activeAssistRequest.status === 'active') {
      const isElderStep = step !== 'child-portal' && step !== 'login' && step !== 'splash' && step !== 'role-selection';
      if (isElderStep) {
        // ONLY update database if current state actually differs from what is already in the database
        if (activeAssistRequest.currentStep !== step || activeAssistRequest.fontSize !== fontSize) {
          DbHelper.updateAssistanceUiState(activeAssistRequest.id, {
            currentStep: step,
            fontSize: fontSize
          });
        }
      }
    }
  }, [step, fontSize, activeAssistRequest]);

  // Direct helper of laser pointer trigger from child
  const triggerLaserPointer = (x: number, y: number) => {
    setLaserPointer({ x, y, active: true });
    // Auto-fades out laser pointer after 2.3 seconds
    setTimeout(() => {
      setLaserPointer(prev => prev ? { ...prev, active: false } : null);
    }, 2300);
  };

  // Direct helper of voice guideline broadcast from child
  const triggerVoiceGuide = (text: string) => {
    setVoiceGuideText(text);
    // Auto-dismisses speech dialog bubble after 4.5 seconds
    setTimeout(() => {
      setVoiceGuideText(null);
    }, 4500);
  };

  // Ensure persistent roles load quickly if cached
  useEffect(() => {
    try {
      const cachedSelectedRole = localStorage.getItem('ansheng_cached_role');
      if (cachedSelectedRole === 'elder' || cachedSelectedRole === 'child') {
        setRole(cachedSelectedRole);
      }
      
      const cachedUser = localStorage.getItem('ansheng_cached_user');
      if (cachedUser) {
        const u = JSON.parse(cachedUser) as User;
        setUser(u);
        setRole(u.role);
      }
    } catch (e) {
      console.warn('Load cached state failed', e);
    }
  }, []);

  const handleRoleSelection = (selectedRole: 'elder' | 'child') => {
    setRole(selectedRole);
    localStorage.setItem('ansheng_cached_role', selectedRole);
    setStep('login');
  };

  const handleLoginSuccess = (phone: string, name: string) => {
    const uid = role === 'elder' ? 'elder_sim_uid' : 'child_sim_uid';
    const avatar = role === 'elder' 
      ? 'https://lh3.googleusercontent.com/aida-public/AB6AXuDZ6haFiXZPhtxz5xt8NZ8ta_6KXXbFAZHF5w5E5V9UADjO_FRW3SWBRMTWXmE0JXfjbad-dFwW9SAav0mlNTLhjei7JtjTCuGrLLsHxSrwnZLi0lUhtihdxm8JUjySF4RwajjGLlCqusqH8EyXyrm7CLCpwMg5CnqOqX0wbuxORB2ff1vtfaIOYo9cvbSEAJrukaDtCX1EJuprs3wA6yz_exs-0Y7CLYcLp0asEtds1hjiHavQvgT8n5PUHAtFYdZDPdtqFP1Ju75d1OA'
      : 'https://lh3.googleusercontent.com/aida-public/AB6AXuDa2CKi1qdK2wCN8SZwI9qe8CONkIsvWheELALEZFjA635jVciq696hepTGgAuJgonNzgy4AYu7I0RsUUjgdMicFPKGRewIZX0kO3v8bzVNNMsqEDbLpniCLvqMWBMWrw5OBHRe_CTmjW_Y4ITh4cWSwONvHvao2IUBBndT3bSQWJxOKz6Cip-6NAc67xdapIgj2b_MwEvkpNT-auykWTJnUEkbwtthI6fSwQvoA-CnUSCGbvyoHXSsvreoQ-2G0jZKgxz1rI97-ZYd';

    const newUser: User = { uid, name, role, phone, avatar };
    
    // Store locally for immediate access and transition to portal immediately
    localStorage.setItem('ansheng_cached_user', JSON.stringify(newUser));
    setUser(newUser);
    setStep(role === 'elder' ? 'elder-home' : 'child-portal');

    // Run remote save fully in the background, ignoring any Firestore failures
    try {
      DbHelper.saveUser(newUser);
    } catch (e) {
      console.warn('Database save run silently bypassed:', e);
    }
  };

  const handleDualLoginSuccess = (
    loginRole: 'elder' | 'child',
    phone: string,
    name: string,
  ) => {
    const baseUser = loginRole === 'elder' ? demoElderUser : demoChildUser;
    const nextUser: User = {
      ...baseUser,
      uid: loginRole === 'elder' ? 'elder_sim_uid' : 'child_sim_uid',
      role: loginRole,
      phone,
      name,
    };

    if (loginRole === 'elder') {
      setDemoElderUser(nextUser);
      localStorage.setItem('ansheng_demo_elder_profile', JSON.stringify(nextUser));
      setDualElderLoggedIn(true);
    } else {
      setDemoChildUser(nextUser);
      localStorage.setItem('ansheng_child_profile_name', nextUser.name);
      localStorage.setItem('ansheng_child_profile_phone', nextUser.phone);
      localStorage.setItem('ansheng_child_profile_avatar', nextUser.avatar || '');
      setDualChildLoggedIn(true);
    }

    try {
      DbHelper.saveUser(nextUser);
    } catch (error) {
      console.warn('Dual login profile save bypassed:', error);
    }
  };

  const handleLogout = () => {
    if (isDualMode) {
      setDualElderLoggedIn(false);
      setStep('elder-home');
      return;
    }
    setUser(null);
    localStorage.removeItem('ansheng_cached_user');
    setStep('role-selection');
  };

  const navigateTo = (nextStep: string) => {
    const activeSos =
      localStorage.getItem('ansheng_active_sos_elder_sim_uid') === 'true';
    if (activeSos && nextStep !== 'sos-screen') {
      setStep('sos-screen');
      alert('紧急求助仍在进行中，请由长辈本人确认安全后再退出。');
      return;
    }
    lastLocalStepRef.current = nextStep;
    setStep(nextStep as AppStep);
  };

  const handleSplashFinish = () => {
    const activeSos =
      localStorage.getItem('ansheng_active_sos_elder_sim_uid') === 'true';
    if (activeSos) {
      setRole('elder');
      setUser(demoElderUser);
      setStep('sos-screen');
      return;
    }

    setIsDualMode(false);
    setUser(null);
    setStep('role-selection');
  };

  const renderElderContent = (
    currentStep: AppStep,
    activeUser: User,
    onLogout: () => void = handleLogout,
  ) => {
    switch (currentStep) {
      case 'elder-home':
        return (
          <ElderHome 
            user={activeUser} 
            onNavigate={navigateTo} 
            onLogout={onLogout}
            fontSize={fontSize}
            view={elderUiState.homeView}
            onViewChange={(homeView) => updateElderUiState({ homeView })}
            onFontSizeChange={setFontSize}
            soundEnabled={elderUiState.soundEnabled}
            onSoundEnabledChange={(soundEnabled) => updateElderUiState({ soundEnabled })}
          />
        );
      case 'report-safe':
        return (
          <ReportSafe 
            user={activeUser} 
            onBack={() => navigateTo('elder-home')} 
            onSuccess={() => navigateTo('safe-success')}
            onNavigate={navigateTo}
          />
        );
      case 'safe-success':
        return (
          <SafeSuccess onBackToHome={() => navigateTo('elder-home')} />
        );
      case 'discomfort-report':
        return (
          <DiscomfortReport 
            user={activeUser} 
            onBack={() => navigateTo('report-safe')} 
            onNavigate={navigateTo}
          />
        );
      case 'say-phrase':
        return (
          <SayPhrase 
            user={activeUser} 
            onBack={() => navigateTo('elder-home')} 
            onNavigate={navigateTo}
            onRequestAssistance={() => navigateTo('assistance-screen')}
            receivedMessages={elderReceivedMessages}
          />
        );
      case 'assistance-screen':
        return (
          <AssistanceScreen 
            user={activeUser} 
            onCancel={() => navigateTo('say-phrase')} 
          />
        );
      case 'contacts-list':
        return (
          <ContactsList 
            user={activeUser} 
            onNavigate={navigateTo} 
          />
        );
      case 'add-member':
        return (
          <AddFamilyMember 
            user={activeUser} 
            onBack={() => navigateTo('contacts-list')} 
            onNavigate={navigateTo}
          />
        );
      case 'daily-health':
        return (
          <DailyHealth 
            user={activeUser} 
            onBack={() => navigateTo('elder-home')} 
          />
        );
      case 'peace-records':
        return (
          <PeaceRecords 
            user={activeUser} 
            onBack={() => navigateTo('report-safe')} 
          />
        );
      case 'sos-screen':
        return (
          <SosScreen 
            user={activeUser} 
            onBack={() => navigateTo('elder-home')} 
          />
        );
      case 'elder-account-settings':
        return (
          <ElderAccountSettings
            user={activeUser}
            onBack={() => navigateTo('elder-home')}
            onSaved={(nextUser) => {
              setDemoElderUser(nextUser);
              if (user?.uid === nextUser.uid) setUser(nextUser);
            }}
          />
        );
      case 'elder-launcher':
        return (
          <SimulatedHomeScreen
            role="elder"
            onOpenApp={() => navigateTo('elder-home')}
            isAssistanceActive={activeAssistRequest?.status === 'active'}
            fontSize={fontSize}
            onChangeFontSize={(sz) => setFontSize(sz)}
            user={activeUser}
            currentElderStep={currentStep}
            syncedPage={elderUiState.launcherPage}
            syncedSubApp={elderUiState.launcherSubApp}
            onLauncherStateChange={({ page, subApp }) => updateElderUiState({
              launcherPage: page,
              launcherSubApp: subApp,
            })}
          />
        );
      default:
        return (
          <ElderHome 
            user={activeUser} 
            onNavigate={navigateTo} 
            onLogout={onLogout}
            fontSize={fontSize}
            view={elderUiState.homeView}
            onViewChange={(homeView) => updateElderUiState({ homeView })}
            onFontSizeChange={setFontSize}
            soundEnabled={elderUiState.soundEnabled}
            onSoundEnabledChange={(soundEnabled) => updateElderUiState({ soundEnabled })}
          />
        );
    }
  };

  const renderElderScreenWithAssistOverlay = (
    currentStep: AppStep,
    activeUser: User,
    onLogout?: () => void,
  ) => {
    const isAssistActive = activeAssistRequest && (activeAssistRequest.status === 'active' || activeAssistRequest.status === 'calling');
    
    return (
      <PhoneViewport 
        embedded={true} 
        style={{ width: '100%', height: '100%', backgroundColor: '#fff8f3' }}
        className="flex-1 flex flex-col min-h-0 relative overflow-hidden select-none"
        scrollSyncStep={currentStep}
        onScrollSync={handleElderScrollSync}
      >
        {/* Render the core elder screen UI underneath */}
        <div className={`elder-font-scaled elder-font-level-${fontSize} w-full h-full flex flex-col`}>
          {renderElderContent(currentStep, activeUser, onLogout)}
        </div>

        {incomingHealthReminder && (
          <div className="absolute top-20 left-4 right-4 z-[120] bg-white border-2 border-orange-300 rounded-3xl shadow-2xl p-4 animate-fade-in pointer-events-auto">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center text-2xl shrink-0">
                💊
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-black text-orange-950">
                    {incomingHealthReminder.senderName || '家人'}给您添加了提醒
                  </span>
                  <span className="text-xs font-bold text-gray-400">
                    {incomingHealthReminder.time || '刚刚'}
                  </span>
                </div>
                <p className="text-base font-black text-gray-800 leading-relaxed mt-2">
                  {incomingHealthReminder.details}
                </p>
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => {
                      setIncomingHealthReminder(null);
                      navigateTo('daily-health');
                    }}
                    className="flex-1 h-10 bg-orange-500 text-white rounded-xl text-sm font-black active:scale-95"
                  >
                    查看健康提醒
                  </button>
                  <button
                    onClick={() => setIncomingHealthReminder(null)}
                    className="px-4 h-10 bg-gray-100 text-gray-700 rounded-xl text-sm font-black active:scale-95"
                  >
                    我知道了
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {incomingChildMessage && !incomingHealthReminder && (
          <div className="absolute top-20 left-4 right-4 z-[115] bg-white border-2 border-emerald-300 rounded-3xl shadow-2xl p-4 animate-fade-in pointer-events-auto">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-2xl shrink-0">
                💌
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-black text-emerald-950">
                    {incomingChildMessage.senderName || '家人'}给您留言
                  </span>
                  <span className="text-xs font-bold text-gray-400">
                    {incomingChildMessage.time || '刚刚'}
                  </span>
                </div>
                <p className="text-base font-black text-gray-800 leading-relaxed mt-2">
                  {incomingChildMessage.messageText || incomingChildMessage.details}
                </p>
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => {
                      setIncomingChildMessage(null);
                      navigateTo('say-phrase');
                    }}
                    className="flex-1 h-10 bg-[#006a65] text-white rounded-xl text-sm font-black active:scale-95"
                  >
                    查看并回复
                  </button>
                  <button
                    onClick={() => setIncomingChildMessage(null)}
                    className="px-4 h-10 bg-gray-100 text-gray-700 rounded-xl text-sm font-black active:scale-95"
                  >
                    我知道了
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* -------------------- VIEW 4: SCREEN ASSISTANCE REMOTE COLLAB MVP -------------------- */}
        {isAssistActive && (
          <>
            {/* Active cooperation mode: NON-BLOCKING overlay that allows the elder to click/operate their phone */}
            {activeAssistRequest.status === 'active' && isElderCooperationActive ? (
              <>
                {/* 1. Status Banner positioned safely above the bottom navigation bar */}
                <DraggableAssistBubble
                  onEndAssistance={async () => {
                    setIsElderCooperationActive(false);
                    if (activeAssistRequest) {
                      await DbHelper.updateAssistanceStatus(activeAssistRequest.id, 'resolved');
                    }
                    alert('已成功断开本次同屏守护，恢复自主模式。');
                  }}
                />

                {/* 2. Visual Markings Overlay (Laser pulsating circle / Arrows) */}
                {activeAssistRequest.highlightType && activeAssistRequest.highlightType !== 'none' && activeAssistRequest.highlightX !== undefined && activeAssistRequest.highlightY !== undefined && (
                  <div 
                    className="absolute pointer-events-none z-50 transition-all duration-300"
                    style={{ 
                       left: `${activeAssistRequest.highlightX}%`, 
                      top: `${activeAssistRequest.highlightY}%`, 
                      transform: 'translate(-50%, -50%)' 
                    }}
                  >
                    {activeAssistRequest.highlightType === 'circle' ? (
                      /* Concentric orange pulsating circles */
                      <div className="relative flex items-center justify-center">
                        <span className="absolute inline-flex h-16 w-16 rounded-full bg-amber-500 opacity-55 animate-ping" />
                        <span className="absolute inline-flex h-10 w-10 rounded-full bg-amber-400 opacity-75 animate-ping" />
                        <span className="relative inline-flex rounded-full h-7 w-7 bg-amber-600 shadow-md border-3 border-white flex items-center justify-center font-black text-xs text-white" style={{ backgroundColor: '#f59e0b' }}>
                          🎯
                        </span>
                        <div className="absolute top-8 left-2 whitespace-nowrap bg-amber-600 text-white font-extrabold text-[9px] px-2 py-0.5 rounded-lg shadow-lg border border-white">
                          👇 点这里
                        </div>
                      </div>
                    ) : (
                      /* Dynamic Bouncing guidance arrow down */
                      <div className="relative flex flex-col items-center select-none animate-bounce" style={{ marginTop: '-20px' }}>
                        <div className="bg-teal-600 text-white font-black text-[9px] px-2 py-0.5 rounded-lg shadow-lg border border-white flex items-center gap-1">
                          📍 请按此处
                        </div>
                        <div className="text-2xl mt-0.5 filter drop-shadow font-serif text-teal-650" style={{ color: '#0d9488' }}>👇</div>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. Text Instruction banner overlay - stacked beautifully above cooperation banner to avoid overlapping */}
                {activeAssistRequest.instructionText && (
                  <div className="absolute bottom-40 left-4 right-4 z-[100] bg-slate-900/95 text-white rounded-[24px] p-4 shadow-2xl border border-slate-700/50 flex flex-col space-y-2.5 pointer-events-auto animate-fade-in select-none">
                    <div className="flex items-start gap-2 text-left">
                      <span className="text-xl shrink-0">👴🏻‍💻</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-[9px] font-black text-emerald-400 tracking-wider uppercase block">晚辈发送的文字步骤指引：</span>
                          <span className="h-1 w-1 rounded-full bg-emerald-400 animate-pulse" />
                        </div>
                        <p className="text-xs font-black text-white leading-normal mt-0.5">
                          {activeAssistRequest.instructionText}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          const utterance = new SpeechSynthesisUtterance(activeAssistRequest.instructionText);
                          utterance.lang = 'zh-CN';
                          window.speechSynthesis.speak(utterance);
                        }}
                        className="flex-1 h-7.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-[9px] font-bold border border-slate-700 transition flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <span>🔊</span>
                        <span>听语音朗读</span>
                      </button>
                      <button
                        onClick={async () => {
                          if (activeAssistRequest) {
                            await DbHelper.updateAssistanceUiState(activeAssistRequest.id, { instructionText: '' });
                          }
                        }}
                        className="px-3 h-7.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[9px] font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                      >
                        我知道了
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* A non-blocking friendly popup inviting elder to accept cooperation - positioned above bottom bar with high z-index */
              activeAssistRequest.status === 'calling' && currentStep !== 'assistance-screen' && (
                <div className="absolute inset-x-4 bottom-28 bg-white/95 shadow-2xl rounded-3xl p-5 border border-teal-100 z-[100] animate-fade-in text-center space-y-4 pointer-events-auto select-none">
                  <div className="flex items-center gap-3 text-left">
                    <span className="text-3xl shrink-0">👩🏻‍💼</span>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-extrabold text-teal-950">收到晚辈请求屏幕同屏控制</h4>
                      <p className="text-[10px] text-gray-550 leading-relaxed font-semibold mt-0.5">
                        晚辈 {activeAssistRequest.targetName || '家人'} 已经接入，是否同意其开始进行远程打卡或配置提醒协助指引？
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2.5">
                    <button
                      onClick={async () => {
                        setIsElderCooperationActive(false);
                        if (activeAssistRequest) {
                          await DbHelper.updateAssistanceStatus(activeAssistRequest.id, 'resolved');
                        }
                        alert('已暂缓启动本次守护屏幕协助服务。');
                      }}
                      className="flex-1 h-9 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-[10.5px] font-black transition active:scale-95 cursor-pointer"
                    >
                      暂不开启
                    </button>
                    <button
                      onClick={async () => {
                        setIsElderCooperationActive(true);
                        if (activeAssistRequest) {
                          await DbHelper.updateAssistanceStatus(activeAssistRequest.id, 'active');
                        }
                        alert('开启屏幕实时音视频代指引已启用！已经连接晚辈端。');
                      }}
                      className="flex-1 h-9 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-[10.5px] font-black transition active:scale-95 shadow-md shadow-teal-500/15 cursor-pointer"
                    >
                      同意代指引
                    </button>
                  </div>
                </div>
              )
            )}
          </>
        )}
      </PhoneViewport>
    );
  };

  const renderDualDeviceContent = (
    side: 'left' | 'right',
    flow: DualDeviceFlow,
  ) => {
    const setFlow = side === 'left' ? setDualLeftFlow : setDualRightFlow;
    const childHomeRef =
      side === 'left'
        ? dualLeftChildHomeCallbackRef
        : dualRightChildHomeCallbackRef;

    if (flow.stage === 'role-selection' || !flow.role) {
      return (
        <RoleSelection
          embedded
          onSelectRole={(selectedRole) =>
            setFlow({ stage: 'login', role: selectedRole })
          }
        />
      );
    }

    if (flow.stage === 'login') {
      return (
        <Login
          role={flow.role}
          embedded
          allowRoleSwitch
          onLoginSuccess={(phone, name) => {
            handleDualLoginSuccess(flow.role!, phone, name);
            setFlow({ stage: 'ready', role: flow.role });
          }}
          onSwitchRole={(selectedRole) =>
            setFlow({ stage: 'login', role: selectedRole })
          }
          onBack={() => setFlow({ stage: 'role-selection', role: null })}
        />
      );
    }

    if (flow.role === 'elder') {
      const activeSos =
        localStorage.getItem('ansheng_active_sos_elder_sim_uid') === 'true';
      const elderDeviceStep = activeSos
        ? 'sos-screen'
        : step === 'child-portal' ||
            step === 'login' ||
            step === 'role-selection' ||
            step === 'splash'
          ? 'elder-home'
          : step;

      return renderElderScreenWithAssistOverlay(
        elderDeviceStep,
        demoElderUser,
        () => setFlow({ stage: 'role-selection', role: null }),
      );
    }

    return (
      <ChildPortal
        user={demoChildUser}
        onUserUpdate={setDemoChildUser}
        elderProfile={demoElderUser}
        onLogout={() => {
          childHomeRef.current = undefined;
          setFlow({ stage: 'role-selection', role: null });
        }}
        elderStep={activeAssistRequest?.currentStep || 'elder-home'}
        onChangeElderStep={async (nextStep) => {
          navigateTo(nextStep);
          if (activeAssistRequest?.status === 'active') {
            await DbHelper.updateAssistanceUiState(activeAssistRequest.id, {
              currentStep: nextStep,
              fontSize,
            });
          }
        }}
        elderFontSize={fontSize}
        onChangeElderFontSize={setFontSize}
        activeAssistRequest={activeAssistRequest}
        elderScrollState={elderScrollState || activeAssistRequest?.scrollState}
        elderUiState={elderUiState}
        onChildHomePress={(callback) => {
          childHomeRef.current = callback;
        }}
        onLaserPointerTrigger={triggerLaserPointer}
        onVoiceGuideTrigger={triggerVoiceGuide}
      />
    );
  };

  // 1. Splash Screen remains fullscreen for brand intro
  if (step === 'splash') {
    if (isDualMode) {
      return (
        <DualLaunchIntro
          onFinish={() => {
            setDualLeftFlow({ stage: 'role-selection', role: null });
            setDualRightFlow({ stage: 'role-selection', role: null });
            setStep('role-selection');
          }}
        />
      );
    }
    return <Splash onFinish={handleSplashFinish} />;
  }

  // 2. Dual Screen Mode view layout
  if (isDualMode) {
    // The left panel represents the Elder's actual local device screen. It should follow local 'step' immediately to avoid lag/flickering.
    const activeSos =
      localStorage.getItem('ansheng_active_sos_elder_sim_uid') === 'true';
    const elderLocalStep = activeSos
      ? 'sos-screen'
      : (step === 'child-portal' || step === 'login' || step === 'role-selection' || step === 'splash')
        ? 'elder-home'
        : step;

    return (
      <div className="min-h-screen w-full bg-[#fcf8f5] flex flex-col font-sans">
        {/* Dynamic Control Dash Bar */}
        <header className="bg-white border-b border-[#ebdccd] shadow-xs sticky top-0 z-50 px-6 py-3 shrink-0">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <img
                src="/brand/ansheng-app-icon.png"
                alt=""
                className="w-10 h-10 rounded-xl object-cover border border-[#ebdccd] shadow-sm"
              />
              <div>
                <h1 className="text-lg font-bold text-[#2d5a57] leading-tight">安声守护 · 双端实时同屏测试</h1>
                <p className="text-xs text-[#8c786a]">老人端求助/报平安，子女端立刻可见！实时双向同步，无需频繁切换登录。</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              {DbHelper.getOfflineMode() ? (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200" title="由于云端配额上限，智能启动本地高精度仿真同步引擎。测试依然完全实时可用！">
                  <span className="w-1.5 h-1.5 bg-amber-500 rounded-full mr-1.5 animate-pulse"></span>
                  本地协作演示模式已启用
                </span>
              ) : (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full mr-1.5 animate-pulse"></span>
                  Firestore 云端直连已就绪
                </span>
              )}
              
              <button
                onClick={() => {
                  setIsDualMode(false);
                  setUser(demoElderUser);
                  setRole('elder');
                  setStep(
                    localStorage.getItem('ansheng_active_sos_elder_sim_uid') === 'true'
                      ? 'sos-screen'
                      : 'elder-home'
                  );
                }}
                className="px-4 py-1.5 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 border border-gray-300 rounded-lg transition-colors"
              >
                切换单屏模式
              </button>
            </div>
          </div>
        </header>

        {/* Informative Hint Banner */}
        <div className="bg-amber-50 border-b border-amber-200/50 py-2.5 px-4 text-center">
          <p className="text-xs text-amber-800 font-bold tracking-wide">
            💡 <strong className="font-extrabold underline text-teal-900">双机物理按键协作演示</strong>：点击任意模拟机最下方的 **「黑色条按钮 (Home键)」** 可将其「最小化」返回手机主屏幕，从而进入微信/设置桌面！
          </p>
        </div>

        {/* Dual Phone Simulators Container */}
        <main className="flex-1 overflow-x-auto overflow-y-auto flex items-start lg:items-center justify-center py-8 px-4 gap-8 md:gap-12 select-none">
          {/* Left Column: Elder Device Frame */}
          <div className="flex flex-col items-center space-y-3 shrink-0">
            <div className="flex items-center space-x-2 bg-[#2d5a57]/10 text-[#2d5a57] px-3 py-1 rounded-full text-xs font-bold shadow-xs">
              <span>👴🏼</span>
              <span>长辈安声端 (模拟机)</span>
            </div>
            
            <div className="phone-simulator relative w-[385px] h-[785px] bg-[#fff8f3] rounded-[44px] shadow-[0_25px_50px_-12px_rgba(0,106,101,0.18)] border-[10px] border-slate-800 flex flex-col overflow-hidden">
              {/* Device Camera Notch */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 h-5 w-32 bg-slate-800 rounded-b-2xl z-50 flex items-center justify-center space-x-3">
                <div className="w-1.5 h-1.5 rounded-full bg-[#1e293b]"></div>
                <div className="w-10 h-1 bg-[#1e293b] rounded-full"></div>
              </div>
              
              {/* Content viewport */}
              <div className="flex-1 flex flex-col min-h-0 pt-5 overflow-hidden relative">
                {renderDualDeviceContent('left', dualLeftFlow)}

                {/* Relative laser pointer overlay */}
                {dualLeftFlow.stage === 'ready' &&
                  dualLeftFlow.role === 'elder' &&
                  laserPointer &&
                  laserPointer.active && (
                  <div 
                    className="absolute pointer-events-none z-50 transition-all duration-350"
                    style={{ left: `${laserPointer.x}%`, top: `${laserPointer.y}%`, transform: 'translate(-50%, -50%)' }}
                  >
                    <div className="relative flex items-center justify-center">
                      <span className="absolute inline-flex h-14 w-14 rounded-full bg-red-400 opacity-60 animate-ping" />
                      <span className="relative inline-flex rounded-full h-5.5 w-5.5 bg-red-650 shadow-md border-2 border-white" style={{ backgroundColor: '#dc2626' }} />
                      
                      <div className="absolute top-6 left-6 whitespace-nowrap bg-red-600 text-white font-extrabold text-[9px] px-2.5 py-1 rounded-lg shadow-lg flex items-center">
                        <span>苏珊 远程指引 👇</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Warm TTS voice guideline notification balloon pop */}
                {dualLeftFlow.stage === 'ready' &&
                  dualLeftFlow.role === 'elder' &&
                  voiceGuideText && (
                  <div className="absolute top-22 left-4 right-4 bg-slate-900/95 text-white rounded-xl p-3 shadow-xl border border-slate-700/60 z-50 animate-bounce flex items-start space-x-2.5">
                    <span className="text-lg shrink-0">👩🏻‍💼</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-black text-emerald-400 tracking-wider">远端语音播报：</p>
                      <p className="text-xs text-white font-black leading-snug mt-0.5">{voiceGuideText}</p>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Bottom Home Indicator Button */}
              <button 
                onClick={() => {
                  if (dualLeftFlow.stage !== 'ready') return;
                  if (dualLeftFlow.role === 'child') {
                    dualLeftChildHomeCallbackRef.current?.();
                    return;
                  }
                  if (localStorage.getItem('ansheng_active_sos_elder_sim_uid') === 'true') {
                    setStep('sos-screen');
                    alert('紧急求助仍在进行中，请先由长辈本人确认安全。');
                    return;
                  }
                  if (step !== 'elder-launcher') {
                    navigateTo('elder-launcher');
                  } else {
                    navigateTo('elder-home');
                  }
                }}
                className={`absolute bottom-1.5 left-1/2 -translate-x-1/2 w-32 h-3 rounded-full z-50 transition-all ${
                  dualLeftFlow.stage === 'ready'
                    ? 'bg-slate-800/80 hover:bg-slate-700 cursor-pointer active:scale-105'
                    : 'bg-slate-400/35 cursor-default'
                }`}
                title="返回平板系统桌面 (Home键)"
              />
            </div>
          </div>

          {/* Connected Bridge Indicator Link */}
          <div className="hidden lg:flex flex-col items-center justify-center space-y-2 text-[#ebdccd]">
            <div className="text-2xl animate-bounce">⚡</div>
            <div className="h-28 w-1 bg-dashed border-r border-[#2d5a57]/20"></div>
            <div className="text-xs font-mono text-[#2d5a57]/40 font-bold uppercase tracking-wider">Cloud Auth</div>
            <div className="h-28 w-1 bg-dashed border-r border-[#2d5a57]/20"></div>
            <div className="text-2xl rotate-180 animate-bounce">⚡</div>
          </div>

          {/* Right Column: Child Device Frame */}
          <div className="flex flex-col items-center space-y-3 shrink-0">
            <div className="flex items-center space-x-2 bg-teal-50 text-teal-800 px-3 py-1 rounded-full text-xs font-bold shadow-xs">
              <span>👩🏻‍💼</span>
              <span>子女守护端 (模拟机)</span>
            </div>

            <div className="phone-simulator relative w-[385px] h-[785px] bg-[#fdfdfd] rounded-[44px] shadow-[0_25px_50px_-12px_rgba(13,148,136,0.15)] border-[10px] border-teal-950 flex flex-col overflow-hidden">
              {/* Device Camera Notch */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 h-5 w-32 bg-teal-950 rounded-b-2xl z-50 flex items-center justify-center space-x-3">
                <div className="w-1.5 h-1.5 rounded-full bg-[#042f2e]"></div>
                <div className="w-10 h-1 bg-[#042f2e] rounded-full"></div>
              </div>

              {/* Content viewport */}
              <div className="flex-1 flex flex-col min-h-0 pt-5 bg-[#f8fafc] overflow-hidden">
                {renderDualDeviceContent('right', dualRightFlow)}
              </div>

              {/* Bottom Home Indicator Button */}
              <button 
                onClick={() => {
                  if (dualRightFlow.stage !== 'ready') return;
                  if (dualRightFlow.role === 'child') {
                    dualRightChildHomeCallbackRef.current?.();
                    return;
                  }
                  if (localStorage.getItem('ansheng_active_sos_elder_sim_uid') === 'true') {
                    setStep('sos-screen');
                    alert('紧急求助仍在进行中，请先由长辈本人确认安全。');
                    return;
                  }
                  if (step !== 'elder-launcher') {
                    navigateTo('elder-launcher');
                  } else {
                    navigateTo('elder-home');
                  }
                }}
                className={`absolute bottom-1.5 left-1/2 -translate-x-1/2 w-32 h-3 rounded-full z-50 transition-all ${
                  dualRightFlow.stage === 'ready'
                    ? 'bg-teal-900/40 hover:bg-teal-950 cursor-pointer active:scale-105'
                    : 'bg-teal-900/20 cursor-default'
                }`}
                title="返回子女桌面 (Home键)"
              />
            </div>
          </div>
        </main>
      </div>
    );
  }

  // 3. Normal Single Mode view layout
  return (
    <div className="min-h-screen w-full bg-[#fff8f3] overflow-x-hidden flex flex-col items-center relative">
      {/* Dev Quick Mode Switcher in Single Mode */}
      {step !== 'role-selection' && step !== 'login' && (
        <div className="absolute top-3 right-3 z-50">
          <button
            onClick={() => setIsDualMode(true)}
            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#006a65] hover:bg-[#005753] rounded-lg shadow-md transition-all flex items-center space-x-1.5"
          >
            <span>📱🤝💻</span>
            <span>开启双端同屏模式</span>
          </button>
        </div>
      )}

      <div className="w-full flex-1 flex flex-col">
        {step === 'role-selection' && (
          <RoleSelection onSelectRole={handleRoleSelection} />
        )}

        {step === 'login' && (
          <Login 
            role={role} 
            onLoginSuccess={handleLoginSuccess}
            onSwitchRole={handleRoleSelection}
            onBack={() => setStep('role-selection')}
          />
        )}

        {step === 'child-portal' && user && (
          <ChildPortal 
            user={user} 
            onLogout={handleLogout} 
            onUserUpdate={setUser}
            elderProfile={demoElderUser}
            elderStep={activeAssistRequest?.currentStep || 'elder-home'}
            onChangeElderStep={async (s) => {
              if (activeAssistRequest && activeAssistRequest.status === 'active') {
                await DbHelper.updateAssistanceUiState(activeAssistRequest.id, {
                  currentStep: s,
                  fontSize: fontSize
                });
              }
            }}
            elderFontSize={fontSize}
            onChangeElderFontSize={(f) => setFontSize(f)}
            activeAssistRequest={activeAssistRequest}
            elderScrollState={activeAssistRequest?.scrollState}
            elderUiState={elderUiState}
            onChildHomePress={(cb) => {
              childHomeCallbackRef.current = cb;
            }}
            onLaserPointerTrigger={triggerLaserPointer}
            onVoiceGuideTrigger={triggerVoiceGuide}
          />
        )}

        {/* If user is elder, render unified elder layout featuring remote-control block overlay & floating dialog */}
        {user && role === 'elder' && step !== 'role-selection' && step !== 'login' && step !== 'child-portal' && (
          <div className="w-full max-w-[430px] h-[100dvh] bg-[#fff8f3] border-x border-gray-100 flex flex-col overflow-hidden relative shadow-md">
            {renderElderScreenWithAssistOverlay(step, user)}

            {/* Relative laser pointer overlay (single screen) */}
            {laserPointer && laserPointer.active && (
              <div 
                className="absolute pointer-events-none z-55 transition-all duration-350"
                style={{ left: `${laserPointer.x}%`, top: `${laserPointer.y}%`, transform: 'translate(-50%, -50%)' }}
              >
                <div className="relative flex items-center justify-center">
                  <span className="absolute inline-flex h-14 w-14 rounded-full bg-red-400 opacity-60 animate-ping" />
                  <span className="relative inline-flex rounded-full h-5.5 w-5.5 bg-red-650 shadow-md border-2 border-white" style={{ backgroundColor: '#dc2626' }} />
                  
                  <div className="absolute top-6 left-6 whitespace-nowrap bg-red-600 text-white font-extrabold text-[9px] px-2.5 py-1 rounded-lg shadow-lg flex items-center">
                    <span>苏珊 远程指引 👇</span>
                  </div>
                </div>
              </div>
            )}

            {/* Warm TTS voice guideline notification balloon pop (single screen) */}
            {voiceGuideText && (
              <div className="absolute top-22 left-4 right-4 bg-slate-900/95 text-white rounded-xl p-3 shadow-xl border border-slate-700/60 z-55 animate-bounce flex items-start space-x-2.5">
                <span className="text-lg shrink-0">👩🏻‍💼</span>
                 <div className="flex-1 min-w-0 font-sans">
                  <p className="text-[10px] font-black text-emerald-400 tracking-wider">远端语音播报：</p>
                  <p className="text-xs text-white font-black leading-snug mt-0.5">{voiceGuideText}</p>
                 </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
