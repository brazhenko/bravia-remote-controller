// API types
export interface TVConfig {
  device_name: string;
  ip_address: string;
  security_token: string;
}

export interface Preferences {
  default_volume: number;
  theme: 'light' | 'dark';
}

export interface TimerInfo {
  scheduled: boolean;
  remaining_seconds: number;
  shutdown_at: string | null;
}

export interface Config {
  version: string;
  tv: TVConfig;
  preferences: Preferences;
  timer: TimerInfo;
}

export interface Status {
  ip_address: string;
  connected: boolean;
  power_state: string;
  timer: TimerInfo;
}
