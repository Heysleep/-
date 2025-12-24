
export type ScriptStyle = '博主口播' | '深度测评' | '产品种草' | '探店访谈' | '生产揭秘';
export type ScriptDuration = '30s' | '45s' | '60s' | '90s' | '120s';

export interface Script {
  id: string;
  topic: string;
  platform: 'Douyin' | 'Xiaohongshu';
  style: ScriptStyle;
  duration: ScriptDuration;
  hook: string;
  content: string;
  scenes: Scene[];
  status: 'draft' | 'completed';
  createdAt: number;
  versions?: ScriptSnapshot[];
}

export interface ScriptSnapshot {
  timestamp: number;
  hook: string;
  scenes: Scene[];
}

export interface Scene {
  time: string;
  visual: string;
  audio: string;
}

export interface Persona {
  name: string;
  ageRange: string;
  keyTraits: string[];
  brandValues: string[];
  targetAudience: string;
}

export interface TopicSuggestion {
  title: string;
  reason: string;
  viralPotential: 'High' | 'Medium';
}

export interface GeneratedVideo {
  id: string;
  prompt: string;
  url: string;
  aspectRatio: '16:9' | '9:16';
  createdAt: number;
}

export type ViewType = 'dashboard' | 'research' | 'generator' | 'persona' | 'studio';
