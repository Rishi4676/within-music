import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { MoodId } from '@/types';

const MOOD_COPY: Record<MoodId, { title: string; body: string }> = {
  calm: {
    title: 'Slow down with WITHIN',
    body: 'Ambient & calm textures are ready to soften the moment.',
  },
  focus: {
    title: 'Ready to lock in?',
    body: 'Your Focus instrumental mix is queued up and distraction-free.',
  },
  workout: {
    title: 'Energy check ⚡',
    body: 'High-voltage tracks are waiting to power your next session.',
  },
  chill: {
    title: 'Good vibes within reach',
    body: 'Unwind with freshly curated chill beats picked for your mood.',
  },
  'late-night': {
    title: 'Midnight sounds',
    body: 'Neon synths and late-night mixes are ready when the city slows down.',
  },
};

function getPrimaryMood(moods: MoodId[]): MoodId {
  return moods[0] || 'chill';
}

export async function scheduleMoodNotifications(
  moods: MoodId[],
  peakHour: number
): Promise<boolean> {
  const mood = getPrimaryMood(moods);
  const moodInfo = MOOD_COPY[mood];

  if (!Capacitor.isNativePlatform()) {
    // Web/PWA Notification permission support
    if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
      await Notification.requestPermission().catch(() => {});
    }
    return true;
  }

  const perm = await LocalNotifications.requestPermissions();
  if (perm.display !== 'granted') return false;

  await LocalNotifications.cancel({
    notifications: [
      { id: 1001 },
      { id: 1002 },
      { id: 1003 },
      { id: 1004 },
      { id: 1005 },
    ],
  }).catch(() => {});

  const peakTime = ((peakHour % 24) + 24) % 24;

  await LocalNotifications.schedule({
    notifications: [
      {
        id: 1001,
        title: 'Good morning from WITHIN',
        body: `Start clear with your ${mood} morning soundtrack.`,
        schedule: { on: { hour: 8, minute: 30 }, allowWhileIdle: true },
        smallIcon: 'ic_stat_within',
      },
      {
        id: 1002,
        title: 'Good afternoon',
        body: 'Midday reset? Fresh picks are right within reach.',
        schedule: { on: { hour: 13, minute: 30 }, allowWhileIdle: true },
        smallIcon: 'ic_stat_within',
      },
      {
        id: 1003,
        title: 'Good evening',
        body: moodInfo.body,
        schedule: { on: { hour: 18, minute: 30 }, allowWhileIdle: true },
        smallIcon: 'ic_stat_within',
      },
      {
        id: 1004,
        title: 'Good night',
        body: 'Wind down gently with late-night ambient and sleep timer.',
        schedule: { on: { hour: 22, minute: 30 }, allowWhileIdle: true },
        smallIcon: 'ic_stat_within',
      },
      {
        id: 1005,
        title: moodInfo.title,
        body: `Your peak listening hour is here — jump right back in.`,
        schedule: { on: { hour: peakTime, minute: 0 }, allowWhileIdle: true },
        smallIcon: 'ic_stat_within',
      },
    ],
  });

  return true;
}

export async function cancelMoodNotifications(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  await LocalNotifications.cancel({
    notifications: [
      { id: 1001 },
      { id: 1002 },
      { id: 1003 },
      { id: 1004 },
      { id: 1005 },
    ],
  }).catch(() => {});
}

export async function sendTestMoodNotification(moods: MoodId[]): Promise<string> {
  const mood = getPrimaryMood(moods);
  const copy = MOOD_COPY[mood];

  if (Capacitor.isNativePlatform()) {
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') {
      return 'Notification permission was denied.';
    }
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 9999,
          title: `WITHIN • ${copy.title}`,
          body: copy.body,
          schedule: { at: new Date(Date.now() + 1200) },
          smallIcon: 'ic_stat_within',
        },
      ],
    });
    return 'Test alert scheduled! It will appear in a second.';
  }

  if (typeof Notification !== 'undefined') {
    let permission = Notification.permission;
    if (permission === 'default') {
      permission = await Notification.requestPermission();
    }
    if (permission === 'granted') {
      new Notification(`WITHIN • ${copy.title}`, { body: copy.body, icon: '/favicon.svg' });
      return 'Test notification sent!';
    }
  }
  return `Preview: "${copy.title}" — ${copy.body}`;
}
