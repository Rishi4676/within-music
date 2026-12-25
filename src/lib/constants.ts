import type { AppSettings, HistoryEntry, MoodId } from '@/types';

export const APP_NAME = 'WITHIN';
export const APP_TAGLINE = 'Every sound. Right within reach.';
export const APP_VERSION = (import.meta.env.VITE_APP_VERSION as string) || '1.0.0';
export const GITHUB_REPO =
  (import.meta.env.VITE_GITHUB_REPO as string) || 'Rishi4676/within-music';
export const API_BASE_URL = ((import.meta.env.VITE_API_BASE_URL as string) || '').replace(/\/+$/, '');

export const DEFAULT_SETTINGS: AppSettings = {
  autoplayQueue: true,
  audioQuality: 'high',
  rememberLastTab: true,
  lastTab: 'home',
  notificationsEnabled: false,
  preferredMoods: ['chill', 'focus'],
  peakHourOverride: null,
};

export interface MoodMeta {
  id: MoodId;
  label: string;
  subtitle: string;
  gradient: string;
  accent: string;
  query: string;
}

export const MOODS: MoodMeta[] = [
  {
    id: 'calm',
    label: 'Calm',
    subtitle: 'Soft textures & slow air',
    gradient: 'from-violet-600/40 via-indigo-700/30 to-slate-950',
    accent: '#A78BFA',
    query: 'calm ambient',
  },
  {
    id: 'focus',
    label: 'Focus',
    subtitle: 'Deep work & clear mind',
    gradient: 'from-blue-600/40 via-cyan-700/30 to-slate-950',
    accent: '#60A5FA',
    query: 'focus lo-fi instrumental',
  },
  {
    id: 'workout',
    label: 'Workout',
    subtitle: 'High voltage momentum',
    gradient: 'from-fuchsia-600/45 via-violet-700/30 to-slate-950',
    accent: '#E879F9',
    query: 'electronic workout',
  },
  {
    id: 'chill',
    label: 'Chill',
    subtitle: 'Golden hour grooves',
    gradient: 'from-indigo-500/40 via-violet-600/30 to-slate-950',
    accent: '#818CF8',
    query: 'chill beats',
  },
  {
    id: 'late-night',
    label: 'Late Night',
    subtitle: 'Neon drives after dark',
    gradient: 'from-purple-700/45 via-blue-900/35 to-black',
    accent: '#8B5CF6',
    query: 'synthwave midnight',
  },
];

export interface TamilCollection {
  id: string;
  label: string;
  query: string;
  gradient: string;
}

export type TamilDirectoryGroup = 'all' | 'modern' | '2000s' | 'old-gold' | 'singers';

export interface TamilDirectorEntry {
  id: string;
  name: string;
  role: string;
  era: Exclude<TamilDirectoryGroup, 'all'>;
  query: string;
  gradient: string;
}

export const TAMIL_COLLECTIONS: TamilCollection[] = [
  { id: 'charts', label: 'Live Top Charts', query: '__LIVE_CHARTS__', gradient: 'from-violet-600/60 to-fuchsia-600/50' },
  { id: 'all', label: 'All Tamil', query: 'tamil hits', gradient: 'from-violet-600/50 to-blue-700/40' },
  { id: 'trending', label: 'New & Trending', query: 'latest tamil songs 2026', gradient: 'from-fuchsia-600/45 to-violet-700/40' },
  { id: 'old-gold', label: 'Old Gold', query: '__OLD_GOLD__', gradient: 'from-amber-600/45 to-violet-900/55' },
  { id: '2010s', label: '2010s Hits', query: '2010s tamil hits', gradient: 'from-blue-600/45 to-indigo-800/45' },
  { id: '2000s', label: '2000s Gold', query: '2000s tamil melody hits', gradient: 'from-indigo-600/45 to-violet-900/50' },
  { id: '90s', label: '90s Classics', query: '90s tamil classics ilaiyaraaja rahman', gradient: 'from-purple-600/50 to-indigo-950/50' },
  { id: '80s', label: '80s Gold', query: '80s tamil songs ilaiyaraaja spb', gradient: 'from-amber-700/40 to-indigo-950/55' },
  { id: '60s-70s', label: '60s–70s Retro', query: 'ms viswanathan old tamil classic songs', gradient: 'from-orange-700/35 to-purple-950/55' },
  { id: 'melody', label: 'Tamil Melody', query: 'tamil love melody songs', gradient: 'from-pink-600/40 to-violet-800/45' },
  { id: 'lofi', label: 'Tamil Lo-Fi', query: 'tamil lofi', gradient: 'from-cyan-600/40 to-indigo-900/50' },
  { id: 'kuthu', label: 'Kuthu & Vibe', query: 'tamil kuthu dance hits', gradient: 'from-rose-600/40 to-violet-800/45' },
];

export const TAMIL_DIRECTORS: TamilDirectorEntry[] = [
  // Modern & Trending Directors
  { id: 'anirudh', name: 'Anirudh Ravichander', role: 'Music Director', era: 'modern', query: 'anirudh ravichander tamil', gradient: 'from-blue-600/50 to-violet-900/50' },
  { id: 'sai', name: 'Sai Abhyankkar', role: 'Music Director', era: 'modern', query: 'sai abhyankkar tamil', gradient: 'from-fuchsia-600/50 to-indigo-900/50' },
  { id: 'sana', name: 'Santhosh Narayanan', role: 'Music Director', era: 'modern', query: 'santhosh narayanan tamil', gradient: 'from-emerald-600/40 to-indigo-900/55' },
  { id: 'imman', name: 'D. Imman', role: 'Music Director', era: 'modern', query: 'd imman tamil', gradient: 'from-violet-600/45 to-slate-900/60' },
  { id: 'samcs', name: 'Sam C.S.', role: 'Music Director', era: 'modern', query: 'sam cs tamil', gradient: 'from-rose-600/45 to-indigo-950/55' },
  { id: 'ghibran', name: 'Ghibran', role: 'Music Director', era: 'modern', query: 'ghibran tamil', gradient: 'from-cyan-600/40 to-violet-900/55' },
  { id: 'sean', name: 'Sean Roldan', role: 'Music Director', era: 'modern', query: 'sean roldan tamil', gradient: 'from-sky-600/45 to-purple-950/50' },
  { id: 'hht', name: 'Hiphop Tamizha', role: 'Music Director', era: 'modern', query: 'hiphop tamizha tamil', gradient: 'from-purple-600/50 to-blue-900/50' },
  { id: 'leon', name: 'Leon James', role: 'Music Director', era: 'modern', query: 'leon james tamil', gradient: 'from-pink-600/40 to-indigo-900/50' },
  { id: 'justin', name: 'Justin Prabhakaran', role: 'Music Director', era: 'modern', query: 'justin prabhakaran tamil', gradient: 'from-teal-600/40 to-violet-900/50' },
  { id: 'vivek-mervin', name: 'Vivek-Mervin', role: 'Music Directors', era: 'modern', query: 'vivek mervin tamil', gradient: 'from-indigo-500/45 to-purple-900/50' },
  { id: 'darbuka', name: 'Darbuka Siva', role: 'Music Director', era: 'modern', query: 'darbuka siva tamil', gradient: 'from-violet-500/45 to-slate-900/60' },
  { id: 'hesham', name: 'Hesham Abdul Wahab', role: 'Music Director', era: 'modern', query: 'hesham abdul wahab tamil', gradient: 'from-amber-600/35 to-violet-900/55' },
  { id: 'nivas', name: 'Nivas K. Prasanna', role: 'Music Director', era: 'modern', query: 'nivas k prasanna tamil', gradient: 'from-blue-700/45 to-purple-950/50' },

  // 2000s Icons
  { id: 'rahman', name: 'A.R. Rahman', role: 'Oscar Legend', era: '2000s', query: 'a r rahman tamil', gradient: 'from-violet-600/55 to-blue-800/50' },
  { id: 'yuvan', name: 'Yuvan Shankar Raja', role: 'Music Director', era: '2000s', query: 'yuvan shankar raja tamil', gradient: 'from-purple-700/55 to-fuchsia-900/45' },
  { id: 'harris', name: 'Harris Jayaraj', role: 'Music Director', era: '2000s', query: 'harris jayaraj tamil', gradient: 'from-cyan-600/45 to-violet-900/50' },
  { id: 'gvp', name: 'G.V. Prakash Kumar', role: 'Music Director', era: '2000s', query: 'gv prakash kumar tamil', gradient: 'from-indigo-600/50 to-fuchsia-900/45' },
  { id: 'vidyasagar', name: 'Vidyasagar', role: 'Music Director', era: '2000s', query: 'vidyasagar tamil songs', gradient: 'from-emerald-700/40 to-violet-950/50' },
  { id: 'dsp', name: 'Devi Sri Prasad', role: 'Music Director', era: '2000s', query: 'devi sri prasad tamil', gradient: 'from-amber-600/45 to-purple-900/50' },
  { id: 'vijay-antony', name: 'Vijay Antony', role: 'Music Director', era: '2000s', query: 'vijay antony tamil', gradient: 'from-rose-700/45 to-indigo-950/50' },
  { id: 'bharathwaj', name: 'Bharathwaj', role: 'Music Director', era: '2000s', query: 'bharathwaj tamil songs', gradient: 'from-sky-700/45 to-violet-950/50' },
  { id: 'mani-sharma', name: 'Mani Sharma', role: 'Music Director', era: '2000s', query: 'mani sharma tamil songs', gradient: 'from-blue-600/45 to-indigo-950/55' },

  // Old Gold Legends
  { id: 'ilaiyaraaja', name: 'Ilaiyaraaja', role: 'Isaignani', era: 'old-gold', query: 'ilaiyaraaja tamil classic songs', gradient: 'from-amber-600/50 to-violet-950/55' },
  { id: 'msv', name: 'M.S. Viswanathan', role: 'Mellisai Mannar', era: 'old-gold', query: 'ms viswanathan tamil old songs', gradient: 'from-orange-700/45 to-purple-950/55' },
  { id: 'kvm', name: 'K.V. Mahadevan', role: 'Golden Era', era: 'old-gold', query: 'kv mahadevan tamil old songs', gradient: 'from-yellow-700/35 to-indigo-950/60' },
  { id: 'deva', name: 'Deva', role: 'Thenisai Thendral', era: 'old-gold', query: 'deva tamil 90s hits', gradient: 'from-pink-700/45 to-indigo-950/55' },
  { id: 'sarajkumar', name: 'S.A. Rajkumar', role: '90s Melody', era: 'old-gold', query: 's a rajkumar tamil songs', gradient: 'from-violet-700/45 to-amber-900/40' },
  { id: 'shankar-ganesh', name: 'Shankar-Ganesh', role: 'Classic Duo', era: 'old-gold', query: 'shankar ganesh tamil old songs', gradient: 'from-indigo-700/45 to-slate-950/60' },
  { id: 'gangai-amaran', name: 'Gangai Amaran', role: '80s Classics', era: 'old-gold', query: 'gangai amaran tamil songs', gradient: 'from-teal-700/40 to-purple-950/55' },
  { id: 'sirpi', name: 'Sirpi', role: '90s Classics', era: 'old-gold', query: 'sirpi tamil songs', gradient: 'from-purple-700/45 to-slate-950/60' },

  // Legendary & Popular Singers
  { id: 'spb', name: 'S.P. Balasubrahmanyam', role: 'Legend Singer', era: 'singers', query: 'sp balasubrahmanyam tamil hits', gradient: 'from-amber-600/45 to-violet-900/55' },
  { id: 'janaki', name: 'S. Janaki', role: 'Legend Singer', era: 'singers', query: 's janaki tamil songs', gradient: 'from-pink-600/45 to-purple-950/50' },
  { id: 'chithra', name: 'K.S. Chithra', role: 'Singer', era: 'singers', query: 'ks chithra tamil songs', gradient: 'from-fuchsia-600/45 to-indigo-950/50' },
  { id: 'susheela', name: 'P. Susheela', role: 'Golden Singer', era: 'singers', query: 'p susheela tamil old songs', gradient: 'from-orange-600/35 to-violet-950/55' },
  { id: 'yesudas', name: 'K.J. Yesudas', role: 'Singer', era: 'singers', query: 'kj yesudas tamil songs', gradient: 'from-sky-600/45 to-indigo-950/55' },
  { id: 'swarnalatha', name: 'Swarnalatha', role: 'Singer', era: 'singers', query: 'swarnalatha tamil songs', gradient: 'from-violet-600/45 to-rose-900/45' },
  { id: 'mano', name: 'Mano', role: 'Singer', era: 'singers', query: 'mano tamil hit songs', gradient: 'from-indigo-600/45 to-blue-950/55' },
  { id: 'hariharan', name: 'Hariharan', role: 'Singer', era: 'singers', query: 'hariharan tamil songs', gradient: 'from-teal-600/40 to-indigo-950/55' },
  { id: 'shankar-m', name: 'Shankar Mahadevan', role: 'Singer', era: 'singers', query: 'shankar mahadevan tamil songs', gradient: 'from-purple-600/45 to-indigo-950/55' },
  { id: 'karthik', name: 'Karthik', role: 'Singer', era: 'singers', query: 'karthik tamil melody songs', gradient: 'from-blue-600/45 to-violet-950/50' },
  { id: 'chinmayi', name: 'Chinmayi', role: 'Singer', era: 'singers', query: 'chinmayi tamil songs', gradient: 'from-pink-600/45 to-violet-950/50' },
  { id: 'shreya', name: 'Shreya Ghoshal', role: 'Singer', era: 'singers', query: 'shreya ghoshal tamil songs', gradient: 'from-fuchsia-600/45 to-violet-950/50' },
  { id: 'sid', name: 'Sid Sriram', role: 'Singer', era: 'singers', query: 'sid sriram tamil', gradient: 'from-cyan-600/45 to-violet-950/50' },
  { id: 'pradeep', name: 'Pradeep Kumar', role: 'Singer', era: 'singers', query: 'pradeep kumar tamil songs', gradient: 'from-emerald-600/35 to-indigo-950/55' },
  { id: 'jonita', name: 'Jonita Gandhi', role: 'Singer', era: 'singers', query: 'jonita gandhi tamil songs', gradient: 'from-rose-600/40 to-indigo-950/55' },
  { id: 'andrea', name: 'Andrea Jeremiah', role: 'Singer', era: 'singers', query: 'andrea jeremiah tamil songs', gradient: 'from-violet-600/45 to-slate-950/60' },
];

export const BROWSE_GENRES = [
  { label: 'Tamil Hits', query: 'tamil hits', gradient: 'from-violet-600/55 to-fuchsia-700/45' },
  { label: 'Kollywood', query: 'kollywood tamil songs', gradient: 'from-blue-600/50 to-violet-800/45' },
  { label: 'Tamil Lo-Fi', query: 'tamil lofi', gradient: 'from-cyan-600/45 to-indigo-900/45' },
  { label: 'Tamil 90s', query: '90s tamil hits', gradient: 'from-purple-700/50 to-indigo-950/50' },
  { label: 'Electronic', query: 'electronic', gradient: 'from-violet-600/50 to-blue-700/40' },
  { label: 'Hip-Hop', query: 'hip hop', gradient: 'from-fuchsia-600/45 to-violet-800/40' },
  { label: 'Lo-Fi', query: 'lo-fi', gradient: 'from-indigo-600/45 to-cyan-800/40' },
  { label: 'Ambient', query: 'ambient', gradient: 'from-blue-600/45 to-slate-800/50' },
  { label: 'Pop', query: 'pop', gradient: 'from-purple-600/45 to-pink-700/40' },
  { label: 'R&B', query: 'rnb soul', gradient: 'from-violet-700/50 to-indigo-900/50' },
  { label: 'Rock', query: 'indie rock', gradient: 'from-sky-600/45 to-violet-900/40' },
  { label: 'Acoustic', query: 'acoustic', gradient: 'from-cyan-700/40 to-indigo-900/40' },
];

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatCount(num?: number): string {
  if (!num || num <= 0) return '0';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export function getGreeting(name?: string | null): string {
  const hour = new Date().getHours();
  const base =
    hour < 12
      ? 'Good morning'
      : hour < 17
        ? 'Good afternoon'
        : hour < 21
          ? 'Good evening'
          : 'Good night';
  const first = name?.trim().split(/\s+/)[0];
  return first ? `${base}, ${first}` : base;
}

export function predictPeakHour(history: HistoryEntry[]): number {
  const totals = new Array<number>(24).fill(0);
  for (const entry of history) {
    if (entry.hourCounts) {
      for (const [hourKey, count] of Object.entries(entry.hourCounts)) {
        const h = Number(hourKey);
        if (h >= 0 && h < 24) totals[h] += count;
      }
    } else if (entry.playedAt) {
      const h = new Date(entry.playedAt).getHours();
      totals[h] += Math.max(1, entry.playCount);
    }
  }
  let bestHour = 20; // Default cozy evening listening hour
  let bestScore = 0;
  for (let h = 0; h < 24; h++) {
    if (totals[h] > bestScore) {
      bestScore = totals[h];
      bestHour = h;
    }
  }
  return bestHour;
}

export function formatHourLabel(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  const suffix = normalized >= 12 ? 'PM' : 'AM';
  const display = normalized % 12 === 0 ? 12 : normalized % 12;
  return `${display}:00 ${suffix}`;
}
