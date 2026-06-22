export interface User {
  uid: string;
  name: string;
  role: 'elder' | 'child';
  phone: string;
  avatar: string;
}

export interface StatusLog {
  id: string;
  uid: string;
  date: string;
  time: string;
  type: 'safe' | 'discomfort' | 'voice' | 'sos' | 'health';
  emoji: string;
  details: string;
  voiceUrl?: string;
  timestamp: any; // Firestore Timestamp or number
  sentTo: string[] | 'all';
  senderUid?: string;
  senderName?: string;
  senderRole?: 'elder' | 'child';
  messageText?: string;
  messageKind?: 'text' | 'voice';
  eventCode?:
    | 'sos_triggered'
    | 'sos_resolved'
    | 'health_task_created'
    | 'health_task_completed';
}

export interface HealthTask {
  id: string;
  uid: string;
  title: string;
  subtitle: string;
  time: string;
  completed: boolean;
  completedAt?: string;
  reminderBy: string;
  dateString: string; // e.g., '5月20日'
}

export interface AssistanceRequest {
  id: string;
  uid: string;
  targetUid: string;
  targetName: string;
  status: 'calling' | 'active' | 'cancelled' | 'resolved';
  timestamp: number;
  initiatedBy?: 'elder' | 'child';
  currentStep?: string;
  fontSize?: number;
  highlightX?: number;
  highlightY?: number;
  highlightType?: 'circle' | 'arrow' | 'none';
  instructionText?: string;
  voiceConnected?: boolean;
  scrollState?: ViewportScrollState;
  elderUiState?: ElderUiState;
}

export interface ViewportScrollState {
  step: string;
  elementIndex: number;
  topRatio: number;
  leftRatio: number;
  updatedAt: number;
}

export interface ElderUiState {
  homeView: 'home' | 'settings';
  launcherPage: number;
  launcherSubApp: 'none' | 'wechat' | 'settings' | 'camera';
  soundEnabled: boolean;
  updatedAt: number;
}

export interface FamilyMember {
  id: string;
  elderUid: string;
  name: string;
  relationship: string;
  phone: string;
  avatar: string;
}
