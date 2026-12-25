import React from 'react';
import { Home, Library, Search, Settings, UserRound, type LucideIcon } from 'lucide-react';
import { WithinLogo } from '@/components/brand/WithinLogo';
import { MiniPlayer } from '@/components/player/MiniPlayer';
import { useAuth } from '@/contexts/AuthContext';
import { usePlayer } from '@/contexts/PlayerContext';
import type { TabId } from '@/types';

interface AppShellProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: LucideIcon }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const AppShell: React.FC<AppShellProps> = ({ activeTab, onSelectTab, children }) => {
  const { user, openAuthModal } = useAuth();
  const { currentTrack } = usePlayer();

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-void text-white">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-white/[0.06] bg-obsidian px-4 py-5">
        <div className="mb-8 px-2">
          <WithinLogo size="md" showWordmark showTagline />
        </div>

        <nav className="flex-1 space-y-1.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-medium transition ${
                  active
                    ? 'bg-gradient-to-r from-violet-brand/25 to-blue-brand/15 text-white border border-violet-brand/30 shadow-glow-sm'
                    : 'text-zinc-400 hover:bg-white/[0.05] hover:text-white border border-transparent'
                }`}
              >
                <Icon size={20} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => (user && !user.isGuest ? onSelectTab('settings') : openAuthModal())}
          className="mt-4 flex items-center gap-3 rounded-2xl bg-charcoal border border-white/[0.07] p-3 text-left transition hover:border-violet-brand/40"
        >
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName}
              className="h-9 w-9 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-gradient text-white">
              <UserRound size={18} />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">
              {user && !user.isGuest ? user.displayName : 'Sign In'}
            </p>
            <p className="truncate text-[11px] text-zinc-400">
              {user && !user.isGuest ? user.email : 'Sync library & playlists'}
            </p>
          </div>
        </button>
      </aside>

      {/* Main Column */}
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-void">
        {/* Ambient top gradient accent */}
        <div className="pointer-events-none absolute -top-32 left-1/4 h-72 w-96 rounded-full bg-violet-brand/10 blur-[100px]" />
        <div className="pointer-events-none absolute -top-24 right-1/4 h-64 w-80 rounded-full bg-blue-brand/10 blur-[100px]" />

        {/* Mobile Top Bar & Quick Tabs */}
        <header className="md:hidden shrink-0 safe-area-top border-b border-white/[0.06] bg-obsidian/90 backdrop-blur-xl px-4 pb-2 pt-2.5 z-20">
          <div className="flex items-center justify-between">
            <WithinLogo size="sm" showWordmark />
            <button
              type="button"
              onClick={() => (user && !user.isGuest ? onSelectTab('settings') : openAuthModal())}
              aria-label="Account"
              className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-elevated border border-white/10"
            >
              {user?.photoURL ? (
                <img src={user.photoURL} alt={user.displayName} className="h-full w-full object-cover" />
              ) : (
                <UserRound size={17} className="text-violet-highlight" />
              )}
            </button>
          </div>
          <div className="mt-2.5 flex gap-2 overflow-x-auto scrollbar-none">
            {NAV_ITEMS.slice(0, 3).map(({ id, label }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  className={`shrink-0 rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                    active
                      ? 'bg-brand-gradient text-white shadow-glow-sm'
                      : 'bg-elevated text-zinc-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Scrollable Content */}
        <main
          className={`relative z-10 flex-1 overflow-y-auto px-4 pt-4 md:px-8 md:pt-6 ${
            currentTrack ? 'pb-40 md:pb-28' : 'pb-24 md:pb-10'
          }`}
        >
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>

        {/* Floating Mini Player */}
        {currentTrack && (
          <div className="pointer-events-none absolute inset-x-0 bottom-[68px] md:bottom-4 z-30 px-3 md:px-6 safe-area-bottom">
            <div className="pointer-events-auto mx-auto max-w-4xl">
              <MiniPlayer />
            </div>
          </div>
        )}

        {/* Mobile Bottom Navigation */}
        <nav className="md:hidden shrink-0 safe-area-bottom border-t border-white/[0.08] bg-obsidian/95 backdrop-blur-xl px-2 py-1.5 z-30">
          <div className="grid grid-cols-4 gap-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition ${
                    active ? 'text-violet-highlight' : 'text-zinc-500'
                  }`}
                >
                  <Icon size={20} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
};
