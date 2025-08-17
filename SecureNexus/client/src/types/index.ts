export interface AuthUser {
  id: string;
  username: string;
  rank: 'OVERSEER' | 'EXECUTIVE' | 'ADMIN' | 'WORKER';
  sector: 'DEFENSE' | 'COMMUNITY' | 'ADMINISTRATIVE' | 'COMMAND';
}

export interface LoginCredentials {
  username: string;
  password: string;
  securityAnswer?: string;
}

export interface WSMessage {
  type: string;
  [key: string]: any;
}

export interface ActivityLogEntry {
  timestamp: string;
  user: string;
  rank: string;
  ip: string;
  action: string;
}
