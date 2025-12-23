
export enum TimerMode {
  Pomodoro = 'pomodoro',
  Stopwatch = 'stopwatch',
}

export enum TimerState {
  Idle = 'idle',
  Running = 'running',
  Paused = 'paused',
  Finished = 'finished',
}

export interface Task {
  id: string;
  text: string;
  completed: boolean;
}

export interface Note {
  id: string;
  text: string;
  createdAt: number;
}

export interface DailyStat {
  pomodoros: number;
  totalMinutes: number;
  date: string; // YYYY-MM-DD
}

export type History = DailyStat[];

export interface AppSettings {
  characterName: string;
  userName: string;
  themeColor: string; // Hex code
  dialogues: {
    start: string;
    end: string;
    random: string[];
  };
  customImage: string | null; // Base64 data URL for Character
  userImage: string | null;   // Base64 data URL for User
  backgroundImage: string | null; // Base64 data URL for Background
}

export type TabId = 'focus' | 'memo' | 'sounds' | 'stats' | 'settings';

export const PRESET_THEMES = {
  pink: '#f472b6',
  blue: '#60a5fa',
  green: '#34d399',
  purple: '#a78bfa',
  orange: '#fb923c',
};

export const DEFAULT_SETTINGS: AppSettings = {
  characterName: 'unknown',
  userName: 'user',
  themeColor: PRESET_THEMES.pink,
  dialogues: {
    start: '在这里自定义开始计时的对话',
    end: '在这里自定义结束计时的对话',
    random: [
      '在这里自定义对话',
      '自定义',
      '支持自定义',
    ],
  },
  customImage: null,
  userImage: null,
  backgroundImage: null,
};
