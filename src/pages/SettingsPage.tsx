import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  CheckCircle2,
  LogOut,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLibrary } from '@/contexts/LibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { APP_VERSION, formatHourLabel, MOODS } from '@/lib/constants';
import {
  cancelMoodNotifications,
  scheduleMoodNotifications,
  sendTestMoodNotification,
} from '@/services/notifications';
import type { AudioQuality, MoodId } from '@/types';

interface SettingsPageProps {
  onCheckUpdate: () => Promise<void>;
  checkingUpdate: boolean;
  updateMessage?: string | null;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  onCheckUpdate,
  checkingUpdate,
  updateMessage,
}) => {
  const { user, openAuthModal, signOut, resendVerification, updateDisplayName } = useAuth();
  const { settings, updateSettings, peakHour } = useLibrary();
  const { sleepMinutesLeft, setSleepTimer } = usePlayer();

  const [alertStatus, setAlertStatus] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState(user?.displayName || '');
  const [profileStatus, setProfileStatus] = useState<string | null>(null);
  const [selectedSleep, setSelectedSleep] = useState<number | null>(null);

  useEffect(() => {
    setNameDraft(user?.displayName || '');
  }, [user?.displayName]);

  useEffect(() => {
    if (!sleepMinutesLeft) setSelectedSleep(null);
  }, [sleepMinutesLeft]);

  const toggleMood = (id: MoodId) => {
    const exists = settings.preferredMoods.includes(id);
    const next = exists
      ? settings.preferredMoods.filter((m) => m !== id)
      : [...settings.preferredMoods, id];
    updateSettings({ preferredMoods: next.length > 0 ? next : ['chill'] });
  };

  const handleToggleNotifications = async () => {
    const next = !settings.notificationsEnabled;
    if (next) {
      const ok = await scheduleMoodNotifications(settings.preferredMoods, peakHour);
      if (ok) {
        updateSettings({ notificationsEnabled: true });
        setAlertStatus(`Daily mood reminders scheduled (peak hour: ${formatHourLabel(peakHour)}).`);
      } else {
        setAlertStatus('Notification permission was not granted.');
      }
    } else {
      await cancelMoodNotifications();
      updateSettings({ notificationsEnabled: false });
      setAlertStatus('Daily notifications paused.');
    }
  };

  const handleTestAlert = async () => {
    const msg = await sendTestMoodNotification(settings.preferredMoods);
    setAlertStatus(msg);
  };

  const handleSaveName = async () => {
    if (!nameDraft.trim()) return;
    await updateDisplayName(nameDraft.trim());
    setProfileStatus('Display name updated!');
    window.setTimeout(() => setProfileStatus(null), 2500);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6 max-w-3xl"
    >
      <div>
        <h1 className="font-display text-3xl font-bold text-white">Settings</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Personalize playback, mood notifications, and your account.
        </p>
      </div>

      {/* Account Card */}
      <section className="rounded-3xl bg-charcoal border border-white/[0.08] p-5 space-y-4">
        <div className="flex items-center gap-3.5">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName}
              className="h-14 w-14 rounded-full object-cover border border-white/10"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-gradient text-white shadow-glow-sm">
              <UserRound size={24} />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-lg font-bold text-white">
              {user && !user.isGuest ? user.displayName : 'Guest Mode'}
            </h2>
            <p className="truncate text-xs text-zinc-400">
              {user && !user.isGuest
                ? user.email
                : 'Sign in to sync playlists, likes, and listening history across devices.'}
            </p>
          </div>
          {user && !user.isGuest ? (
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-rose-500/15 hover:text-rose-300 hover:border-rose-500/30"
            >
              <LogOut size={14} />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={openAuthModal}
              className="rounded-full bg-brand-gradient px-4 py-2 text-xs font-semibold text-white shadow-glow-sm"
            >
              Sign In
            </button>
          )}
        </div>

        {user && !user.isGuest && (
          <div className="space-y-3 border-t border-white/[0.06] pt-4">
            <div className="flex flex-wrap gap-2">
              <input
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="Update display name"
                className="flex-1 min-w-[180px] rounded-xl bg-elevated border border-white/10 px-3 py-2 text-sm text-white focus:border-violet-brand focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleSaveName()}
                className="rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/15"
              >
                Save Name
              </button>
            </div>
            {profileStatus && <p className="text-xs text-emerald-400">{profileStatus}</p>}
            {!user.emailVerified ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-500/10 border border-amber-500/30 px-3.5 py-2.5 text-xs text-amber-200">
                <span>Your email is not verified yet.</span>
                <button
                  type="button"
                  onClick={() => void resendVerification()}
                  className="font-semibold underline hover:text-white"
                >
                  Resend verification email
                </button>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
                <CheckCircle2 size={14} />
                <span>Email verified</span>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Playback Settings */}
      <section className="rounded-3xl bg-charcoal border border-white/[0.08] p-5 space-y-4">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
          <Sliders size={17} className="text-violet-highlight" />
          Playback & Experience
        </h2>

        <ToggleRow
          label="Autoplay queue"
          description="Automatically advance to the next track when one ends."
          enabled={settings.autoplayQueue}
          onToggle={() => updateSettings({ autoplayQueue: !settings.autoplayQueue })}
        />

        <ToggleRow
          label="Remember last tab"
          description="Reopen WITHIN on the tab you last visited."
          enabled={settings.rememberLastTab}
          onToggle={() => updateSettings({ rememberLastTab: !settings.rememberLastTab })}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
          <div>
            <p className="text-sm font-medium text-white">Audio Quality</p>
            <p className="text-xs text-zinc-400">Choose streaming quality preference.</p>
          </div>
          <select
            value={settings.audioQuality}
            onChange={(e) => updateSettings({ audioQuality: e.target.value as AudioQuality })}
            className="rounded-xl bg-elevated border border-white/10 px-3 py-2 text-xs font-medium text-white focus:border-violet-brand focus:outline-none"
          >
            <option value="auto">Auto</option>
            <option value="high">High (Best Available)</option>
            <option value="standard">Standard</option>
            <option value="data-saver">Data Saver</option>
          </select>
        </div>

        {/* Sleep Timer */}
        <div className="border-t border-white/[0.06] pt-4">
          <div className="flex items-center justify-between mb-2.5">
            <p className="flex items-center gap-2 text-sm font-medium text-white">
              <Moon size={16} className="text-violet-highlight" />
              Sleep Timer
            </p>
            {sleepMinutesLeft && (
              <span className="text-xs font-semibold text-violet-highlight">
                {sleepMinutesLeft} min left
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {[null, 15, 30, 45, 60].map((min) => {
              const isSelected = min === null ? !sleepMinutesLeft : selectedSleep === min && Boolean(sleepMinutesLeft);
              return (
                <button
                  key={String(min)}
                  type="button"
                  onClick={() => {
                    setSelectedSleep(min);
                    setSleepTimer(min);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition border ${
                    isSelected
                      ? 'bg-brand-gradient border-transparent text-white'
                      : 'bg-elevated border-white/10 text-zinc-300 hover:border-violet-brand/40'
                  }`}
                >
                  {min === null ? 'Off' : `${min} min`}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Mood-Aware Daily Local Notifications */}
      <section className="rounded-3xl bg-charcoal border border-white/[0.08] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <Bell size={17} className="text-violet-highlight" />
            Mood-Aware Daily Alerts
          </h2>
          <button
            type="button"
            onClick={() => void handleTestAlert()}
            className="inline-flex items-center gap-1.5 rounded-full bg-violet-brand/20 border border-violet-brand/40 px-3 py-1.5 text-xs font-semibold text-violet-highlight hover:bg-violet-brand/30"
          >
            <Sparkles size={13} />
            Test Alert
          </button>
        </div>

        <ToggleRow
          label="Daily listening reminders"
          description={`Good Morning, Afternoon, Evening, Good Night + predicted peak hour (${formatHourLabel(peakHour)}).`}
          enabled={settings.notificationsEnabled}
          onToggle={() => void handleToggleNotifications()}
        />

        <div>
          <p className="mb-2 text-xs font-medium text-zinc-400">Preferred notification moods</p>
          <div className="flex flex-wrap gap-2">
            {MOODS.map((m) => {
              const selected = settings.preferredMoods.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMood(m.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
                    selected
                      ? 'bg-violet-brand/25 border-violet-brand/50 text-white'
                      : 'bg-elevated border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {alertStatus && (
          <p className="rounded-xl bg-white/5 px-3 py-2 text-xs text-violet-highlight">{alertStatus}</p>
        )}
      </section>

      {/* About & Updates */}
      <section className="rounded-3xl bg-charcoal border border-white/[0.08] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-brand/15 text-violet-highlight">
              <ShieldCheck size={20} />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">WITHIN v{APP_VERSION}</p>
              <p className="text-xs text-zinc-400">
                Audius · Jamendo · iTunes · Deezer · LRCLIB
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={checkingUpdate}
            onClick={() => void onCheckUpdate()}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/15 disabled:opacity-50"
          >
            <RefreshCw size={14} className={checkingUpdate ? 'animate-spin' : ''} />
            {checkingUpdate ? 'Checking...' : 'Check for Updates'}
          </button>
        </div>
        {updateMessage && (
          <p className="rounded-xl bg-white/5 px-3 py-2 text-xs text-violet-highlight">
            {updateMessage}
          </p>
        )}
      </section>
    </motion.div>
  );
};

const ToggleRow: React.FC<{
  label: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
}> = ({ label, description, enabled, onToggle }) => (
  <div className="flex items-center justify-between gap-4">
    <div className="min-w-0">
      <p className="text-sm font-medium text-white">{label}</p>
      <p className="text-xs text-zinc-400">{description}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={onToggle}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
        enabled ? 'bg-brand-gradient' : 'bg-elevated border border-white/15'
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          enabled ? 'left-[22px]' : 'left-0.5'
        }`}
      />
    </button>
  </div>
);
