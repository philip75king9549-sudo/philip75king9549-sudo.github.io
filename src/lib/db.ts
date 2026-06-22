import { 
  collection, 
  addDoc, 
  getDocs, 
  onSnapshot, 
  query, 
  where, 
  orderBy, 
  doc, 
  updateDoc, 
  setDoc,
  serverTimestamp,
  getDoc,
  limit,
  deleteDoc
} from 'firebase/firestore';
import { db, auth } from './firebase';
import { User, StatusLog, HealthTask, FamilyMember, AssistanceRequest } from '../types';
import {
  DEMO_CHILD_AVATAR,
  DEMO_CHILD_NAME,
  DEMO_CHILD_PHONE,
  DEMO_CHILD_RELATIONSHIP,
  DEMO_ELDER_UID,
} from './demoIdentity';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

let isOfflineMode = false;
try {
  isOfflineMode = localStorage.getItem('ansheng_is_offline_mode_active') === 'true';
} catch (e) {}

export function getOfflineMode() {
  return isOfflineMode;
}

export function setOfflineMode(active: boolean) {
  isOfflineMode = active;
  try {
    localStorage.setItem('ansheng_is_offline_mode_active', String(active));
    // Trigger window storage storage events for reactive tab updates
    window.dispatchEvent(new Event('storage'));
  } catch (e) {}
}

export function handleFirestoreError(error: any, operationType: OperationType, path: string | null) {
  const errMsg = error instanceof Error ? error.message : String(error);
  const isQuota = errMsg.toLowerCase().includes('quota') || errMsg.toLowerCase().includes('exhausted') || (error && error.code === 'resource-exhausted');
  
  if (isQuota && !isOfflineMode) {
    console.warn('⚠️ Firebase quota exceeded! Automatically switching to High-Performance Offline-Local Engine to ensure fluid user experience.');
    setOfflineMode(true);
  }

  const errInfo: FirestoreErrorInfo = {
    error: errMsg,
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified || null,
      isAnonymous: auth.currentUser?.isAnonymous || null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  
  if (!isOfflineMode) {
    console.warn('Firestore Error (Gracefully handoff to Offline Engine):', JSON.stringify(errInfo));
  }
}

// In-Memory & LocalStorage safe Backup Store
const LOCAL_STORAGE_KEY_PREFIX = 'ansheng_';

const getLocal = <T>(key: string, defaultValue: T): T => {
  try {
    const val = localStorage.getItem(LOCAL_STORAGE_KEY_PREFIX + key);
    return val ? JSON.parse(val) : defaultValue;
  } catch (e) {
    return defaultValue;
  }
};

const setLocal = <T>(key: string, value: T): void => {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + key, JSON.stringify(value));
  } catch (e) {}
};

const hasLocal = (key: string): boolean => {
  try {
    return localStorage.getItem(LOCAL_STORAGE_KEY_PREFIX + key) !== null;
  } catch {
    return false;
  }
};

// Seed generic default family members
const DEFAULT_MEMBERS = (elderUid: string): FamilyMember[] => [
  {
    id: `${elderUid}_member_1`,
    elderUid,
    name: DEMO_CHILD_NAME,
    relationship: DEMO_CHILD_RELATIONSHIP,
    phone: DEMO_CHILD_PHONE,
    avatar: DEMO_CHILD_AVATAR,
  },
];

const DEFAULT_HEALTH_TASKS = (elderUid: string): HealthTask[] => {
  const today = new Date();
  const dateString = `${today.getMonth() + 1}月${today.getDate()}日`;
  return [
    {
      id: `${elderUid}_task_1`,
      uid: elderUid,
      title: '早上 8:00 吃药',
      subtitle: '降压药',
      time: '08:00',
      completed: true,
      reminderBy: DEMO_CHILD_NAME,
      dateString,
      completedAt: '08:05'
    },
    {
      id: `${elderUid}_task_2`,
      uid: elderUid,
      title: '上午 10:00 喝水',
      subtitle: '记得喝一杯水',
      time: '10:00',
      completed: false,
      reminderBy: DEMO_CHILD_NAME,
      dateString
    },
    {
      id: `${elderUid}_task_3`,
      uid: elderUid,
      title: '下午 15:00 测血压',
      subtitle: '记录测血压',
      time: '15:00',
      completed: false,
      reminderBy: DEMO_CHILD_NAME,
      dateString
    },
    {
      id: `${elderUid}_task_4`,
      uid: elderUid,
      title: '明天 09:30 复诊',
      subtitle: '市人民医院',
      time: '09:30',
      completed: false,
      reminderBy: DEMO_CHILD_NAME,
      dateString: '明天'
    }
  ];
};

// Local Event Listeners Interface
interface LocalListenerRegistry {
  familyMembers: Map<string, Array<(p: FamilyMember[]) => void>>;
  statusLogs: Map<string, Array<(p: StatusLog[]) => void>>;
  healthTasks: Map<string, Array<(p: HealthTask[]) => void>>;
  assistanceRequests: Map<string, Array<(p: AssistanceRequest | null) => void>>;
  activeAssistance: Map<string, Array<(p: AssistanceRequest | null) => void>>;
  eldersUpdates: Map<string, Array<(p: { logs: StatusLog[], elders: User[], activeAssists: AssistanceRequest[] }) => void>>;
}

const localListeners: LocalListenerRegistry = {
  familyMembers: new Map(),
  statusLogs: new Map(),
  healthTasks: new Map(),
  assistanceRequests: new Map(),
  activeAssistance: new Map(),
  eldersUpdates: new Map(),
};

// Dispatch functions to immediately broadcast changes locally
function notifyFamilyMembers(elderUid: string) {
  const cached =
    elderUid === DEMO_ELDER_UID
      ? DEFAULT_MEMBERS(elderUid)
      : getLocal<FamilyMember[]>(`members_${elderUid}`, DEFAULT_MEMBERS(elderUid));
  if (elderUid === DEMO_ELDER_UID) {
    setLocal(`members_${elderUid}`, cached);
    setLocal(`members_initialized_${elderUid}`, true);
  }
  const list = localListeners.familyMembers.get(elderUid);
  if (list) {
    list.forEach(cb => cb(cached));
  }
}

function normalizeDemoStatusLogs(logs: StatusLog[]): StatusLog[] {
  return logs.map((log) => {
    if (log.uid !== DEMO_ELDER_UID) return log;
    const fromChild =
      log.senderRole === 'child' || log.senderUid === 'child_sim_uid';
    return {
      ...log,
      senderName: fromChild ? DEMO_CHILD_NAME : log.senderName,
      details: log.details?.replace(/李大强/g, DEMO_CHILD_NAME),
      messageText: log.messageText?.replace(/李大强/g, DEMO_CHILD_NAME),
    };
  });
}

function notifyStatusLogs(elderUid: string) {
  const cached = normalizeDemoStatusLogs(
    getLocal<StatusLog[]>(`statusLogs_${elderUid}`, []),
  );
  if (elderUid === DEMO_ELDER_UID) {
    setLocal(`statusLogs_${elderUid}`, cached);
  }
  const list = localListeners.statusLogs.get(elderUid);
  if (list) {
    list.forEach(cb => cb(cached));
  }
}

function notifyHealthTasks(elderUid: string) {
  const cached = getLocal<HealthTask[]>(
    `healthTasks_${elderUid}`,
    DEFAULT_HEALTH_TASKS(elderUid),
  ).map((task) =>
    elderUid === DEMO_ELDER_UID
      ? { ...task, reminderBy: DEMO_CHILD_NAME }
      : task,
  );
  if (elderUid === DEMO_ELDER_UID) {
    setLocal(`healthTasks_${elderUid}`, cached);
  }
  const list = localListeners.healthTasks.get(elderUid);
  if (list) {
    list.forEach(cb => cb(cached));
  }
}

function notifyAssistanceRequests(elderUid: string) {
  const req = getLocal<AssistanceRequest | null>(`active_assistance_${elderUid}`, null);
  const list = localListeners.assistanceRequests.get(elderUid);
  if (list) {
    list.forEach(cb => cb(req));
  }
}

function notifyActiveAssistance(elderUid: string) {
  const req = getLocal<AssistanceRequest | null>(`active_assistance_${elderUid}`, null);
  const list = localListeners.activeAssistance.get(elderUid);
  if (list) {
    list.forEach(cb => cb(req));
  }
}

function notifyEldersUpdates() {
  const oneHourAgo = Date.now() - 60 * 60 * 1000;
  const logs = normalizeDemoStatusLogs(getLocal<StatusLog[]>('all_statusLogs', []));
  const activeAssists = getLocal<AssistanceRequest[]>('all_activeAssists', [])
    .filter(a => (a.status === 'calling' || a.status === 'active') && DbHelper.getTimestampValue(a.timestamp) >= oneHourAgo);
  const elders = getLocal<User[]>('all_users', []);

  localListeners.eldersUpdates.forEach((list) => {
    list.forEach(cb => cb({ logs, elders, activeAssists }));
  });
}

function triggerAllLocalListeners() {
  localListeners.familyMembers.forEach((_, uid) => notifyFamilyMembers(uid));
  localListeners.statusLogs.forEach((_, uid) => notifyStatusLogs(uid));
  localListeners.healthTasks.forEach((_, uid) => notifyHealthTasks(uid));
  localListeners.assistanceRequests.forEach((_, uid) => notifyAssistanceRequests(uid));
  localListeners.activeAssistance.forEach((_, uid) => notifyActiveAssistance(uid));
  notifyEldersUpdates();
}

// Global storage sync across multiple tabs or frames/iframes
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key && event.key.startsWith(LOCAL_STORAGE_KEY_PREFIX)) {
      triggerAllLocalListeners();
    }
  });
}

export class DbHelper {
  static startLocalDemoSession(): void {
    setOfflineMode(true);

    const elderLogs = getLocal<StatusLog[]>('statusLogs_elder_sim_uid', []);
    const allLogs = getLocal<StatusLog[]>('all_statusLogs', []);
    const mergedLogs = new Map<string, StatusLog>();
    [...allLogs, ...elderLogs].forEach((log) => mergedLogs.set(log.id, log));
    const synchronizedLogs = Array.from(mergedLogs.values()).sort(
      (a, b) => DbHelper.getTimestampValue(b.timestamp) - DbHelper.getTimestampValue(a.timestamp)
    );
    setLocal('statusLogs_elder_sim_uid', synchronizedLogs.filter((log) => log.uid === 'elder_sim_uid'));
    setLocal('all_statusLogs', synchronizedLogs);

    const activeRequests = getLocal<AssistanceRequest[]>('all_activeAssists', []);
    const inactiveRequests = activeRequests.map((request) =>
      request.status === 'calling' || request.status === 'active'
        ? { ...request, status: 'resolved' as const }
        : request
    );

    setLocal('all_activeAssists', inactiveRequests);
    setLocal('active_assistance_elder_sim_uid', null);
    notifyAssistanceRequests('elder_sim_uid');
    notifyActiveAssistance('elder_sim_uid');
    notifyStatusLogs('elder_sim_uid');
    notifyEldersUpdates();
  }

  static getOfflineMode(): boolean {
    return isOfflineMode;
  }

  static setOfflineMode(active: boolean): void {
    setOfflineMode(active);
  }

  // Save or Update User
  static async saveUser(user: User): Promise<void> {
    if (!isOfflineMode) {
      try {
        await setDoc(doc(db, 'users', user.uid), user, { merge: true });
      } catch (e) {
        console.warn('Firestore saveUser error, saving locally:', e);
        handleFirestoreError(e, OperationType.WRITE, `users/${user.uid}`);
      }
    }
    setLocal(`user_${user.uid}`, user);
    
    const users = getLocal<User[]>('all_users', []);
    const idx = users.findIndex(u => u.uid === user.uid);
    if (idx !== -1) {
      users[idx] = user;
    } else {
      users.push(user);
    }
    setLocal('all_users', users);
    notifyEldersUpdates();
  }

  static async getUser(uid: string): Promise<User | null> {
    if (isOfflineMode) {
      return getLocal<User | null>(`user_${uid}`, null);
    }
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      if (snap.exists()) {
        const u = snap.data() as User;
        setLocal(`user_${uid}`, u);
        
        const users = getLocal<User[]>('all_users', []);
        const idx = users.findIndex(item => item.uid === uid);
        if (idx !== -1) {
          users[idx] = u;
        } else {
          users.push(u);
        }
        setLocal('all_users', users);
        return u;
      }
    } catch (e) {
      console.warn('Firestore getUser failed, loading cached user');
      handleFirestoreError(e, OperationType.GET, `users/${uid}`);
    }
    return getLocal<User | null>(`user_${uid}`, null);
  }

  // Get or Initialize Family Members
  static async getFamilyMembers(elderUid: string, callback: (payload: FamilyMember[]) => void): Promise<() => void> {
    if (elderUid === DEMO_ELDER_UID) {
      const onlySusan = DEFAULT_MEMBERS(elderUid);
      setLocal(`members_${elderUid}`, onlySusan);
      setLocal(`members_initialized_${elderUid}`, true);
      callback(onlySusan);

      const demoListeners = localListeners.familyMembers.get(elderUid) || [];
      demoListeners.push(callback);
      localListeners.familyMembers.set(elderUid, demoListeners);

      return () => {
        const currentList = localListeners.familyMembers.get(elderUid) || [];
        const index = currentList.indexOf(callback);
        if (index !== -1) currentList.splice(index, 1);
        localListeners.familyMembers.set(elderUid, currentList);
      };
    }

    const cached = getLocal<FamilyMember[]>(`members_${elderUid}`, []);
    const initialized =
      getLocal<boolean>(`members_initialized_${elderUid}`, false) ||
      hasLocal(`members_${elderUid}`);
    if (initialized) {
      callback(cached);
    } else {
      const defaults = DEFAULT_MEMBERS(elderUid);
      setLocal(`members_${elderUid}`, defaults);
      setLocal(`members_initialized_${elderUid}`, true);
      callback(defaults);
    }

    const list = localListeners.familyMembers.get(elderUid) || [];
    list.push(callback);
    localListeners.familyMembers.set(elderUid, list);

    if (isOfflineMode) {
      return () => {
        const currentList = localListeners.familyMembers.get(elderUid) || [];
        const index = currentList.indexOf(callback);
        if (index !== -1) {
          currentList.splice(index, 1);
          localListeners.familyMembers.set(elderUid, currentList);
        }
      };
    }

    let unsubscribeFirestore: (() => void) | undefined;
    try {
      const q = query(collection(db, 'family_members'), where('elderUid', '==', elderUid));
      unsubscribeFirestore = onSnapshot(q, async (snapshot) => {
        let members: FamilyMember[] = [];
        snapshot.forEach((doc) => {
          members.push({ id: doc.id, ...doc.data() } as FamilyMember);
        });

        if (members.length === 0) {
          const defaults = DEFAULT_MEMBERS(elderUid);
          for (const m of defaults) {
            const docRef = doc(collection(db, 'family_members'));
            await setDoc(docRef, { ...m, id: docRef.id });
            members.push({ ...m, id: docRef.id });
          }
        }

        setLocal(`members_${elderUid}`, members);
        notifyFamilyMembers(elderUid);
      }, (err) => {
        console.warn('Snapshot error, fallback to local members', err);
        handleFirestoreError(err, OperationType.GET, 'family_members');
      });
    } catch (e) {
      console.warn('getFamilyMembers initialization error:', e);
    }

    return () => {
      const currentList = localListeners.familyMembers.get(elderUid) || [];
      const index = currentList.indexOf(callback);
      if (index !== -1) {
        currentList.splice(index, 1);
        localListeners.familyMembers.set(elderUid, currentList);
      }
      if (unsubscribeFirestore) unsubscribeFirestore();
    };
  }

  // Add Family Member
  static async addFamilyMember(member: Omit<FamilyMember, 'id'>): Promise<void> {
    const id = isOfflineMode ? 'offline_' + Math.random().toString(36).substr(2, 9) : doc(collection(db, 'family_members')).id;
    if (!isOfflineMode) {
      try {
        await setDoc(doc(db, 'family_members', id), { ...member, id });
      } catch (e) {
        console.warn('Firestore addFamilyMember error', e);
        handleFirestoreError(e, OperationType.CREATE, `family_members/${id}`);
      }
    }
    
    const cached = getLocal<FamilyMember[]>(`members_${member.elderUid}`, DEFAULT_MEMBERS(member.elderUid));
    cached.push({ ...member, id });
    setLocal(`members_${member.elderUid}`, cached);
    setLocal(`members_initialized_${member.elderUid}`, true);
    notifyFamilyMembers(member.elderUid);
  }

  // Update Family Member
  static async updateFamilyMember(id: string, member: Partial<FamilyMember>): Promise<void> {
    if (!isOfflineMode) {
      try {
        const docRef = doc(db, 'family_members', id);
        await updateDoc(docRef, member);
      } catch (e) {
        console.warn('Firestore updateFamilyMember error', e);
        handleFirestoreError(e, OperationType.UPDATE, `family_members/${id}`);
      }
    }
    
    if (member.elderUid) {
      const cached = getLocal<FamilyMember[]>(`members_${member.elderUid}`, []);
      const index = cached.findIndex(t => t.id === id);
      if (index !== -1) {
        cached[index] = { ...cached[index], ...member };
        setLocal(`members_${member.elderUid}`, cached);
        setLocal(`members_initialized_${member.elderUid}`, true);
        notifyFamilyMembers(member.elderUid);
      }
    }
  }

  // Delete Family Member
  static async deleteFamilyMember(id: string, elderUid: string): Promise<void> {
    if (!isOfflineMode) {
      try {
        const docRef = doc(db, 'family_members', id);
        await deleteDoc(docRef);
      } catch (e) {
        console.warn('Firestore deleteFamilyMember error', e);
        handleFirestoreError(e, OperationType.DELETE, `family_members/${id}`);
      }
    }
    
    const cached = getLocal<FamilyMember[]>(`members_${elderUid}`, []);
    const updated = cached.filter(t => t.id !== id);
    setLocal(`members_${elderUid}`, updated);
    setLocal(`members_initialized_${elderUid}`, true);
    notifyFamilyMembers(elderUid);
  }

  // Helper to extract timestamp
  static getTimestampValue(ts: any): number {
    if (!ts) return Date.now();
    if (typeof ts === 'number') return ts;
    if (ts.seconds) return ts.seconds * 1000;
    if (ts.toMillis) return ts.toMillis();
    return Date.now();
  }

  // Get status logs
  static getStatusLogs(elderUid: string, callback: (logs: StatusLog[]) => void): () => void {
    const cached = normalizeDemoStatusLogs(
      getLocal<StatusLog[]>(`statusLogs_${elderUid}`, []),
    );
    if (elderUid === DEMO_ELDER_UID) {
      setLocal(`statusLogs_${elderUid}`, cached);
    }
    callback(cached);

    const list = localListeners.statusLogs.get(elderUid) || [];
    list.push(callback);
    localListeners.statusLogs.set(elderUid, list);

    if (isOfflineMode) {
      return () => {
        const currentList = localListeners.statusLogs.get(elderUid) || [];
        const index = currentList.indexOf(callback);
        if (index !== -1) {
          currentList.splice(index, 1);
          localListeners.statusLogs.set(elderUid, currentList);
        }
      };
    }

    let unsubscribeFirestore: (() => void) | undefined;
    try {
      const q = query(
        collection(db, 'status_logs'), 
        where('uid', '==', elderUid)
      );
      
      unsubscribeFirestore = onSnapshot(q, (snapshot) => {
        const logs: StatusLog[] = [];
        snapshot.forEach((doc) => {
          const d = doc.data();
          logs.push({
            id: doc.id,
            ...d,
            timestamp: DbHelper.getTimestampValue(d.timestamp)
          } as StatusLog);
        });

        logs.sort((a, b) => b.timestamp - a.timestamp);

        setLocal(`statusLogs_${elderUid}`, logs);
        notifyStatusLogs(elderUid);
      }, (err) => {
        console.warn('Status Logs snapshot error, fallback to cache', err);
        handleFirestoreError(err, OperationType.GET, 'status_logs');
      });
    } catch (e) {
      console.warn('getStatusLogs initialization error:', e);
    }

    return () => {
      const currentList = localListeners.statusLogs.get(elderUid) || [];
      const index = currentList.indexOf(callback);
      if (index !== -1) {
        currentList.splice(index, 1);
        localListeners.statusLogs.set(elderUid, currentList);
      }
      if (unsubscribeFirestore) unsubscribeFirestore();
    };
  }

  // Log status
  static async addStatusLog(log: Omit<StatusLog, 'id' | 'timestamp'>): Promise<void> {
    const id = Math.random().toString();
    const logData = {
      ...log,
      timestamp: Date.now()
    };
    if (!isOfflineMode) {
      try {
        await addDoc(collection(db, 'status_logs'), {
          ...log,
          timestamp: serverTimestamp()
        });
      } catch (e) {
        console.warn('Firestore addStatusLog error', e);
        handleFirestoreError(e, OperationType.CREATE, 'status_logs');
      }
    }
    
    // Local Update
    const cached = getLocal<StatusLog[]>(`statusLogs_${log.uid}`, []);
    const newLog: StatusLog = {
      ...log,
      id,
      timestamp: Date.now()
    };
    cached.unshift(newLog);
    setLocal(`statusLogs_${log.uid}`, cached);

    // Sync to all logs
    const allLogs = getLocal<StatusLog[]>('all_statusLogs', []);
    allLogs.unshift(newLog);
    setLocal('all_statusLogs', allLogs);

    notifyStatusLogs(log.uid);
    notifyEldersUpdates();
  }

  static async clearChatLogs(elderUid: string): Promise<void> {
    const localLogs = getLocal<StatusLog[]>(`statusLogs_${elderUid}`, []);
    setLocal(
      `statusLogs_${elderUid}`,
      localLogs.filter((log) => log.type !== 'voice')
    );

    const allLogs = getLocal<StatusLog[]>('all_statusLogs', []);
    setLocal(
      'all_statusLogs',
      allLogs.filter((log) => !(log.uid === elderUid && log.type === 'voice'))
    );

    notifyStatusLogs(elderUid);
    notifyEldersUpdates();

    if (!isOfflineMode) {
      try {
        const chatQuery = query(
          collection(db, 'status_logs'),
          where('uid', '==', elderUid),
          where('type', '==', 'voice')
        );
        const snapshot = await getDocs(chatQuery);
        await Promise.all(snapshot.docs.map((item) => deleteDoc(item.ref)));
      } catch (e) {
        console.warn('Firestore clearChatLogs error', e);
        handleFirestoreError(e, OperationType.DELETE, 'status_logs');
      }
    }

  }

  // Health task stream
  static getHealthTasks(elderUid: string, callback: (tasks: HealthTask[]) => void): () => void {
    const cached = getLocal<HealthTask[]>(`healthTasks_${elderUid}`, []).map(
      (task) =>
        elderUid === DEMO_ELDER_UID
          ? { ...task, reminderBy: DEMO_CHILD_NAME }
          : task,
    );
    if (cached.length > 0) {
      callback(cached);
    } else {
      const defaults = DEFAULT_HEALTH_TASKS(elderUid);
      setLocal(`healthTasks_${elderUid}`, defaults);
      callback(defaults);
    }

    const list = localListeners.healthTasks.get(elderUid) || [];
    list.push(callback);
    localListeners.healthTasks.set(elderUid, list);

    if (isOfflineMode) {
      return () => {
        const currentList = localListeners.healthTasks.get(elderUid) || [];
        const index = currentList.indexOf(callback);
        if (index !== -1) {
          currentList.splice(index, 1);
          localListeners.healthTasks.set(elderUid, currentList);
        }
      };
    }

    let unsubscribeFirestore: (() => void) | undefined;
    try {
      const q = query(collection(db, 'health_tasks'), where('uid', '==', elderUid));
      unsubscribeFirestore = onSnapshot(q, async (snapshot) => {
        let tasks: HealthTask[] = [];
        snapshot.forEach((doc) => {
          tasks.push({ id: doc.id, ...doc.data() } as HealthTask);
        });

        if (tasks.length === 0) {
          const defaults = DEFAULT_HEALTH_TASKS(elderUid);
          for (const t of defaults) {
            const docRef = doc(collection(db, 'health_tasks'));
            await setDoc(docRef, { ...t, id: docRef.id });
            tasks.push({ ...t, id: docRef.id });
          }
        }

        tasks.sort((a,b) => a.time.localeCompare(b.time));

        if (elderUid === DEMO_ELDER_UID) {
          tasks = tasks.map((task) => ({
            ...task,
            reminderBy: DEMO_CHILD_NAME,
          }));
        }
        setLocal(`healthTasks_${elderUid}`, tasks);
        notifyHealthTasks(elderUid);
      }, (err) => {
        console.warn('Health task snapshot error', err);
        handleFirestoreError(err, OperationType.GET, 'health_tasks');
      });
    } catch (e) {
      console.warn('getHealthTasks initialization error:', e);
    }

    return () => {
      const currentList = localListeners.healthTasks.get(elderUid) || [];
      const index = currentList.indexOf(callback);
      if (index !== -1) {
        currentList.splice(index, 1);
        localListeners.healthTasks.set(elderUid, currentList);
      }
      if (unsubscribeFirestore) unsubscribeFirestore();
    };
  }

  // Complete task
  static async toggleTask(taskId: string, elderUid: string, completed: boolean): Promise<void> {
    const timeStr = completed ? new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : null;
    if (!isOfflineMode) {
      try {
        const docRef = doc(db, 'health_tasks', taskId);
        await updateDoc(docRef, {
          completed: completed,
          completedAt: timeStr
        });
      } catch (e) {
        console.warn('Firestore update health_tasks task error', e);
        handleFirestoreError(e, OperationType.UPDATE, `health_tasks/${taskId}`);
      }
    }
    
    const cached = getLocal<HealthTask[]>(`healthTasks_${elderUid}`, []);
    const index = cached.findIndex(t => t.id === taskId);
    if (index !== -1) {
      cached[index].completed = completed;
      cached[index].completedAt = timeStr || undefined;
      setLocal(`healthTasks_${elderUid}`, cached);
      notifyHealthTasks(elderUid);
    }
  }

  // Reset health tasks
  static async resetAllTasks(elderUid: string): Promise<void> {
    if (!isOfflineMode) {
      try {
        const q = query(collection(db, 'health_tasks'), where('uid', '==', elderUid));
        const snap = await getDocs(q);
        snap.forEach(async (d) => {
          await updateDoc(doc(db, 'health_tasks', d.id), {
            completed: false,
            completedAt: null
          });
        });
      } catch (e) {
        console.warn('Reset all tasks failed', e);
        handleFirestoreError(e, OperationType.UPDATE, 'health_tasks');
      }
    }
    
    const cached = getLocal<HealthTask[]>(`healthTasks_${elderUid}`, []);
    cached.forEach(t => {
      t.completed = false;
      t.completedAt = undefined;
    });
    setLocal(`healthTasks_${elderUid}`, cached);
    notifyHealthTasks(elderUid);
  }

  // Add new health task
  static async addHealthTask(task: Omit<HealthTask, 'id'>): Promise<void> {
    const id = isOfflineMode ? 'offline_' + Math.random().toString(36).substr(2, 9) : doc(collection(db, 'health_tasks')).id;
    if (!isOfflineMode) {
      try {
        await setDoc(doc(db, 'health_tasks', id), { ...task, id });
      } catch (e) {
        console.warn('addHealthTask error', e);
        handleFirestoreError(e, OperationType.CREATE, `health_tasks/${id}`);
      }
    }
    
    const cached = getLocal<HealthTask[]>(`healthTasks_${task.uid}`, []);
    const newTask: HealthTask = {
      ...task,
      id
    };
    cached.push(newTask);
    cached.sort((a,b) => a.time.localeCompare(b.time));
    setLocal(`healthTasks_${task.uid}`, cached);
    notifyHealthTasks(task.uid);
  }

  // Screen Assistance calls
  static getAssistanceRequest(elderUid: string, callback: (req: AssistanceRequest | null) => void): () => void {
    const cached = getLocal<AssistanceRequest | null>(`active_assistance_${elderUid}`, null);
    callback(cached);

    const list = localListeners.assistanceRequests.get(elderUid) || [];
    list.push(callback);
    localListeners.assistanceRequests.set(elderUid, list);

    if (isOfflineMode) {
      return () => {
        const currentList = localListeners.assistanceRequests.get(elderUid) || [];
        const index = currentList.indexOf(callback);
        if (index !== -1) {
          currentList.splice(index, 1);
          localListeners.assistanceRequests.set(elderUid, currentList);
        }
      };
    }

    let unsubscribeFirestore: (() => void) | undefined;
    try {
      const q = query(
        collection(db, 'assistance_requests'),
        where('uid', '==', elderUid)
      );
      unsubscribeFirestore = onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          const reqs: AssistanceRequest[] = [];
          snapshot.forEach((doc) => {
            reqs.push({ id: doc.id, ...doc.data() } as AssistanceRequest);
          });
          reqs.sort((a, b) => b.timestamp - a.timestamp);
          setLocal(`active_assistance_${elderUid}`, reqs[0]);
          notifyAssistanceRequests(elderUid);
        } else {
          setLocal(`active_assistance_${elderUid}`, null);
          notifyAssistanceRequests(elderUid);
        }
      }, (err) => {
        console.warn('Assistance Request snapshot error', err);
        handleFirestoreError(err, OperationType.GET, 'assistance_requests');
      });
    } catch (e) {
      console.warn('getAssistanceRequest initialization error:', e);
    }

    return () => {
      const currentList = localListeners.assistanceRequests.get(elderUid) || [];
      const index = currentList.indexOf(callback);
      if (index !== -1) {
        currentList.splice(index, 1);
        localListeners.assistanceRequests.set(elderUid, currentList);
      }
      if (unsubscribeFirestore) unsubscribeFirestore();
    };
  }

  // Initiate screen calling help request
  static async requestAssistance(
    elderUid: string,
    elderName: string,
    targetUid: string,
    targetName: string,
    initiatedBy: 'elder' | 'child' = 'elder'
  ): Promise<string> {
    const id = isOfflineMode ? 'offline_assist_' + Math.random().toString(36).substr(2, 9) : doc(collection(db, 'assistance_requests')).id;
    const req: AssistanceRequest = {
      id,
      uid: elderUid,
      targetUid,
      targetName,
      status: 'calling',
      timestamp: Date.now(),
      initiatedBy
    };
    if (!isOfflineMode) {
      try {
        await setDoc(doc(db, 'assistance_requests', id), req);
      } catch (e) {
        console.warn('request assistance firestore error', e);
        handleFirestoreError(e, OperationType.CREATE, `assistance_requests/${id}`);
      }
    }
    
    setLocal(`active_assistance_${elderUid}`, req);
    
    const allAssists = getLocal<AssistanceRequest[]>('all_activeAssists', []);
    const idx = allAssists.findIndex(a => a.id === id);
    if (idx !== -1) {
      allAssists[idx] = req;
    } else {
      allAssists.push(req);
    }
    setLocal('all_activeAssists', allAssists);

    notifyAssistanceRequests(elderUid);
    notifyActiveAssistance(elderUid);
    notifyEldersUpdates();
    return id;
  }

  static async updateAssistanceStatus(reqId: string, status: 'calling' | 'active' | 'cancelled' | 'resolved'): Promise<void> {
    if (!isOfflineMode) {
      try {
        await updateDoc(doc(db, 'assistance_requests', reqId), { status });
      } catch (e) {
        console.warn('updateAssistanceStatus error:', e);
        handleFirestoreError(e, OperationType.UPDATE, `assistance_requests/${reqId}`);
      }
    }
    
    const allAssists = getLocal<AssistanceRequest[]>('all_activeAssists', []);
    const idx = allAssists.findIndex(a => a.id === reqId);
    if (idx !== -1) {
      allAssists[idx].status = status;
      setLocal('all_activeAssists', allAssists);
      const elderUid = allAssists[idx].uid;
      setLocal(`active_assistance_${elderUid}`, allAssists[idx]);
      notifyAssistanceRequests(elderUid);
      notifyActiveAssistance(elderUid);
    }
    notifyEldersUpdates();
  }

  static async updateAssistanceUiState(reqId: string, fields: Record<string, any>): Promise<void> {
    if (!isOfflineMode) {
      try {
        await updateDoc(doc(db, 'assistance_requests', reqId), fields);
      } catch (e) {
        console.warn('updateAssistanceUiState error', e);
        handleFirestoreError(e, OperationType.UPDATE, `assistance_requests/${reqId}`);
      }
    }
    
    const allAssists = getLocal<AssistanceRequest[]>('all_activeAssists', []);
    const idx = allAssists.findIndex(a => a.id === reqId);
    if (idx !== -1) {
      allAssists[idx] = { ...allAssists[idx], ...fields };
      setLocal('all_activeAssists', allAssists);
      const elderUid = allAssists[idx].uid;
      setLocal(`active_assistance_${elderUid}`, allAssists[idx]);
      notifyAssistanceRequests(elderUid);
      notifyActiveAssistance(elderUid);
    }
    notifyEldersUpdates();
  }

  // Stream current active assistance request for the elder
  static listenToActiveAssistance(elderUid: string, callback: (req: AssistanceRequest | null) => void): () => void {
    const cached = getLocal<AssistanceRequest | null>(`active_assistance_${elderUid}`, null);
    callback(cached);

    const list = localListeners.activeAssistance.get(elderUid) || [];
    list.push(callback);
    localListeners.activeAssistance.set(elderUid, list);

    if (isOfflineMode) {
      return () => {
        const currentList = localListeners.activeAssistance.get(elderUid) || [];
        const index = currentList.indexOf(callback);
        if (index !== -1) {
          currentList.splice(index, 1);
          localListeners.activeAssistance.set(elderUid, currentList);
        }
      };
    }

    let unsubscribeFirestore: (() => void) | undefined;
    try {
      const q = query(
        collection(db, 'assistance_requests'),
        where('uid', '==', elderUid),
        where('status', 'in', ['calling', 'active'])
      );
      unsubscribeFirestore = onSnapshot(q, (snap) => {
        if (snap.empty) {
          setLocal(`active_assistance_${elderUid}`, null);
          notifyActiveAssistance(elderUid);
        } else {
          const oneHourAgo = Date.now() - 60 * 60 * 1000;
          const docs = snap.docs
            .map(doc => {
              const d = doc.data();
              return { 
                id: doc.id, 
                ...d, 
                timestamp: DbHelper.getTimestampValue(d.timestamp) 
              } as AssistanceRequest;
            })
            .filter(doc => doc.timestamp >= oneHourAgo);

          if (docs.length === 0) {
            setLocal(`active_assistance_${elderUid}`, null);
            notifyActiveAssistance(elderUid);
          } else {
            docs.sort((a, b) => b.timestamp - a.timestamp);
            setLocal(`active_assistance_${elderUid}`, docs[0]);
            notifyActiveAssistance(elderUid);
          }
        }
      }, (err) => {
        console.warn('listenToActiveAssistance snapshot error', err);
        handleFirestoreError(err, OperationType.GET, 'assistance_requests');
      });
    } catch (e) {
      console.warn('listenToActiveAssistance error', e);
    }

    return () => {
      const currentList = localListeners.activeAssistance.get(elderUid) || [];
      const index = currentList.indexOf(callback);
      if (index !== -1) {
        currentList.splice(index, 1);
        localListeners.activeAssistance.set(elderUid, currentList);
      }
      if (unsubscribeFirestore) unsubscribeFirestore();
    };
  }

  // Child Portal helper: Stream all active alerts / safety notifications
  static getEldersUpdates(childUid: string, callback: (updates: { logs: StatusLog[], elders: User[], activeAssists: AssistanceRequest[] }) => void): () => void {
    const initialLogs = normalizeDemoStatusLogs(
      getLocal<StatusLog[]>('all_statusLogs', []),
    );
    const initialElders = getLocal<User[]>('all_users', []);
    const activeCutoff = Date.now() - 15 * 60 * 1000;
    const initialAssists = getLocal<AssistanceRequest[]>('all_activeAssists', [])
      .filter(a =>
        (a.status === 'calling' || a.status === 'active') &&
        DbHelper.getTimestampValue(a.timestamp) >= activeCutoff
      );
    
    callback({ logs: initialLogs, elders: initialElders, activeAssists: initialAssists });

    const list = localListeners.eldersUpdates.get(childUid) || [];
    list.push(callback);
    localListeners.eldersUpdates.set(childUid, list);

    if (isOfflineMode) {
      return () => {
        const currentList = localListeners.eldersUpdates.get(childUid) || [];
        const index = currentList.indexOf(callback);
        if (index !== -1) {
          currentList.splice(index, 1);
          localListeners.eldersUpdates.set(childUid, currentList);
        }
      };
    }

    let unsubLogs: (() => void) | undefined;
    let unsubElders: (() => void) | undefined;
    let unsubAssists: (() => void) | undefined;

    try {
      const logsQuery = query(collection(db, 'status_logs'));
      const assistsQuery = query(collection(db, 'assistance_requests'), where('status', 'in', ['calling', 'active']));
      const eldersQuery = query(collection(db, 'users'), where('role', '==', 'elder'));

      let cachedUpdates: { logs: StatusLog[], elders: User[], activeAssists: AssistanceRequest[] } = { 
        logs: initialLogs, 
        elders: initialElders, 
        activeAssists: initialAssists 
      };

      unsubLogs = onSnapshot(logsQuery, (snap) => {
        const logs: StatusLog[] = [];
        snap.forEach(doc => {
          const d = doc.data();
          logs.push({ 
            id: doc.id, 
            ...d, 
            timestamp: DbHelper.getTimestampValue(d.timestamp)
          } as StatusLog);
        });
        
        logs.sort((a, b) => b.timestamp - a.timestamp);

        cachedUpdates.logs = logs;
        setLocal('all_statusLogs', logs);
        notifyEldersUpdates();
      }, (err) => {
        console.warn('getEldersUpdates logs snapshot error', err);
        handleFirestoreError(err, OperationType.GET, 'status_logs');
      });

      unsubElders = onSnapshot(eldersQuery, (snap) => {
        const elders: User[] = [];
        snap.forEach(doc => {
          elders.push(doc.data() as User);
        });
        cachedUpdates.elders = elders;
        setLocal('all_users', elders);
        notifyEldersUpdates();
      }, (err) => {
        console.warn('getEldersUpdates elders snapshot error', err);
        handleFirestoreError(err, OperationType.GET, 'users');
      });

      unsubAssists = onSnapshot(assistsQuery, (snap) => {
        const assists: AssistanceRequest[] = [];
        const oneHourAgo = Date.now() - 60 * 60 * 1000;
        snap.forEach(doc => {
          const d = doc.data();
          const ts = DbHelper.getTimestampValue(d.timestamp);
          if (ts >= oneHourAgo) {
            assists.push({ 
              id: doc.id, 
              ...d, 
              timestamp: ts 
            } as AssistanceRequest);
          }
        });
        
        assists.sort((a, b) => b.timestamp - a.timestamp);

        cachedUpdates.activeAssists = assists;
        setLocal('all_activeAssists', assists);
        notifyEldersUpdates();
      }, (err) => {
        console.warn('getEldersUpdates assists snapshot error', err);
        handleFirestoreError(err, OperationType.GET, 'assistance_requests');
      });

    } catch (e) {
      console.warn('getEldersUpdates initialization error:', e);
    }

    return () => {
      const currentList = localListeners.eldersUpdates.get(childUid) || [];
      const index = currentList.indexOf(callback);
      if (index !== -1) {
        currentList.splice(index, 1);
        localListeners.eldersUpdates.set(childUid, currentList);
      }
      if (unsubLogs) unsubLogs();
      if (unsubElders) unsubElders();
      if (unsubAssists) unsubAssists();
    };
  }
}
