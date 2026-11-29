import type { BotLevel } from '../engine';

export type Experience = 'new' | 'casual' | 'regular';
export type Speed = 'relaxed' | 'normal' | 'fast';
export type Difficulty = 'friendly' | 'balanced' | 'sharp';
export type RoomTheme = 'classic' | 'royal' | 'ruby' | 'midnight';
export type StartTier = 'silver' | 'gold' | 'diamond';

export interface Profile {
  nickname: string;
  experience: Experience;
  mode: 'centre' | 'imaginary';
  seats: 4 | 5;
  speed: Speed;
  difficulty: Difficulty;
  startTier: StartTier;
  sound: boolean;
  haptics: boolean;
  reminders: boolean;
}

export const PROFILE_DEFAULTS: Profile = {
  nickname: '',
  experience: 'casual',
  mode: 'centre',
  seats: 5,
  speed: 'normal',
  difficulty: 'balanced',
  startTier: 'silver',
  sound: true,
  haptics: true,
  reminders: false,
};

/** Multiplier on how long the computer players think before acting. */
export const SPEED_FACTOR: Record<Speed, number> = { relaxed: 1.5, normal: 1, fast: 0.55 };

/** Styles the computer players use at each difficulty, seat by seat. */
export const DIFFICULTY_LEVELS: Record<Difficulty, BotLevel[]> = {
  friendly: ['easy', 'easy', 'medium', 'easy'],
  balanced: ['tight', 'loose', 'medium', 'easy'],
  sharp: ['tight', 'medium', 'loose', 'tight'],
};

/** Room lighting over the lobby and table photo. Classic is free; the rest come with Pro. */
export const ROOM_THEMES: { id: RoomTheme; name: string; overlay: string; swatch: string; pro: boolean }[] = [
  { id: 'classic', name: 'Classic', overlay: 'rgba(0,0,0,0)', swatch: '#1E7A4A', pro: false },
  { id: 'royal', name: 'Royal Blue', overlay: 'rgba(20,40,110,0.28)', swatch: '#2A4FB0', pro: true },
  { id: 'ruby', name: 'Ruby Lounge', overlay: 'rgba(120,20,40,0.26)', swatch: '#A3263C', pro: true },
  { id: 'midnight', name: 'Midnight', overlay: 'rgba(5,8,20,0.42)', swatch: '#141A2E', pro: true },
];

export function themeOverlay(id: RoomTheme, pro: boolean): string {
  const t = ROOM_THEMES.find(x => x.id === id) ?? ROOM_THEMES[0];
  return t.pro && !pro ? ROOM_THEMES[0].overlay : t.overlay;
}

export function greeting(nickname: string, hour = new Date().getHours()): string {
  const part = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const name = nickname.trim();
  return name ? `${part}, ${name}` : part;
}
