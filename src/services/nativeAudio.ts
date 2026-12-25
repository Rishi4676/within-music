import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { Track } from '@/types';

export interface PlaybackStateEvent {
  isPlaying: boolean;
  isBuffering: boolean;
  positionMs: number;
  durationMs: number;
  trackId?: string;
}

export interface WithinAudioPlugin {
  play(options: {
    trackId: string;
    url: string;
    title: string;
    artist: string;
    album?: string;
    artworkUrl?: string;
    durationMs?: number;
  }): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  stop(): Promise<void>;
  seekTo(options: { positionMs: number }): Promise<void>;
  setVolume(options: { volume: number }): Promise<void>;
  prefetchQueue(options: { urls: string[] }): Promise<void>;
  addListener(
    eventName: 'playbackState',
    listener: (event: PlaybackStateEvent) => void
  ): Promise<PluginListenerHandle>;
  addListener(eventName: 'trackEnded', listener: () => void): Promise<PluginListenerHandle>;
  addListener(eventName: 'nextRequested', listener: () => void): Promise<PluginListenerHandle>;
  addListener(eventName: 'prevRequested', listener: () => void): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'playbackError',
    listener: (event: { message: string }) => void
  ): Promise<PluginListenerHandle>;
}

export interface WithinUpdaterPlugin {
  getAppVersion(): Promise<{ versionName: string; versionCode: number }>;
  downloadAndInstall(options: { url: string; fileName: string }): Promise<void>;
  addListener(
    eventName: 'downloadProgress',
    listener: (event: { progress: number; downloadedBytes: number; totalBytes: number }) => void
  ): Promise<PluginListenerHandle>;
}

export const isNativeAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

export const WithinAudio = registerPlugin<WithinAudioPlugin>('WithinAudio');
export const WithinUpdater = registerPlugin<WithinUpdaterPlugin>('WithinUpdater');

export async function playOnNative(track: Track): Promise<void> {
  await WithinAudio.play({
    trackId: track.id,
    url: track.streamUrl,
    title: track.title,
    artist: track.artist,
    album: track.album || 'WITHIN',
    artworkUrl: track.artworkUrl,
    durationMs: Math.max(0, Math.round(track.duration * 1000)),
  });
}
