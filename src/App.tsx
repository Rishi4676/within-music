import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AuthModal } from '@/components/auth/AuthModal';
import { BrandLoader } from '@/components/brand/BrandLoader';
import { MaintenanceGate } from '@/components/common/MaintenanceGate';
import { NetworkBanner } from '@/components/common/NetworkBanner';
import { TrackMenu } from '@/components/common/TrackMenu';
import { UpdateScreen } from '@/components/common/UpdateScreen';
import { AppShell } from '@/components/layout/AppShell';
import { NowPlaying } from '@/components/player/NowPlaying';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { LibraryProvider, useLibrary } from '@/contexts/LibraryContext';
import { PlayerProvider, usePlayer } from '@/contexts/PlayerContext';
import { MOODS } from '@/lib/constants';
import { DetailPage } from '@/pages/DetailPage';
import { HomePage } from '@/pages/HomePage';
import { LibraryPage } from '@/pages/LibraryPage';
import { SearchPage } from '@/pages/SearchPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { fetchHomeFeed } from '@/services/musicApi';
import { checkForLatestRelease, type UpdateInfo } from '@/services/updater';
import type { HomeFeed, MoodId, RouteView, TabId, Track } from '@/types';

const AppContent: React.FC = () => {
  const { loading: authLoading } = useAuth();
  const {
    settings,
    maintenance,
    playlists,
    loading: libraryLoading,
    isLiked,
    toggleLike,
    createPlaylist,
    addTrackToPlaylist,
    updateSettings,
  } = useLibrary();
  const { playNextInQueue, addToQueue } = usePlayer();

  const [historyStack, setHistoryStack] = useState<RouteView[]>([{ type: 'tab', tab: 'home' }]);
  const [searchSeed, setSearchSeed] = useState('');
  const [homeFeed, setHomeFeed] = useState<HomeFeed | null>(null);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [menuState, setMenuState] = useState<{
    track: Track | null;
    onRemove?: () => void;
  }>({ track: null });
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);
  const restoredTabRef = useRef(false);

  const currentView = historyStack[historyStack.length - 1];
  const activeTab: TabId = currentView.type === 'tab' ? currentView.tab : 'library';

  // Restore last tab once library settings finish loading on launch
  useEffect(() => {
    if (libraryLoading || restoredTabRef.current) return;
    restoredTabRef.current = true;
    if (settings.rememberLastTab && settings.lastTab && settings.lastTab !== 'home') {
      setHistoryStack((prev) =>
        prev.length === 1 && prev[0].type === 'tab' && prev[0].tab === 'home'
          ? [{ type: 'tab', tab: settings.lastTab }]
          : prev
      );
    }
  }, [libraryLoading, settings.rememberLastTab, settings.lastTab]);

  const loadFeed = useCallback((forceRefresh = false) => {
    if (!forceRefresh) setFeedLoading(true);
    setFeedError(null);
    fetchHomeFeed(forceRefresh)
      .then((feed) => {
        if (feed.trending.length === 0 && (feed.tamil?.length ?? 0) === 0) {
          setFeedError('Could not reach music providers. Check your internet connection.');
        }
        setHomeFeed(feed);
      })
      .catch(() => setFeedError('Failed to load online discovery feed.'))
      .finally(() => setFeedLoading(false));
  }, []);

  useEffect(() => {
    loadFeed(false);
    // Auto-refresh live charts & trending songs every 15 minutes
    const timer = window.setInterval(() => loadFeed(true), 15 * 60_000);
    return () => window.clearInterval(timer);
  }, [loadFeed]);

  // Silent background check for GitHub Release `latest`
  useEffect(() => {
    void checkForLatestRelease().then((info) => {
      if (info?.hasUpdate) setUpdateInfo(info);
    });
  }, []);

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    setUpdateMessage(null);
    try {
      const info = await checkForLatestRelease();
      if (info?.hasUpdate) {
        setUpdateInfo(info);
      } else if (info) {
        setUpdateMessage(`You're on the latest version (v${info.currentVersion}).`);
      } else {
        setUpdateMessage('Could not reach GitHub Releases right now.');
      }
    } finally {
      setCheckingUpdate(false);
    }
  };

  const selectTab = useCallback(
    (tab: TabId) => {
      setHistoryStack([{ type: 'tab', tab }]);
      if (settings.rememberLastTab) {
        updateSettings({ lastTab: tab });
      }
    },
    [settings.rememberLastTab, updateSettings]
  );

  const pushView = useCallback((view: RouteView) => {
    setHistoryStack((prev) => [...prev, view]);
  }, []);

  const goBack = useCallback(() => {
    setHistoryStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : [{ type: 'tab', tab: 'home' }]));
  }, []);

  const handleBrowseMood = useCallback(
    (mood: MoodId) => {
      const meta = MOODS.find((m) => m.id === mood);
      setSearchSeed(meta?.query || mood);
      selectTab('search');
    },
    [selectTab]
  );

  if (authLoading) {
    return <BrandLoader fullScreen size="lg" label="WITHIN" />;
  }

  return (
    <>
      <NetworkBanner />
      <MaintenanceGate config={maintenance} />
      <UpdateScreen update={updateInfo} onDismiss={() => setUpdateInfo(null)} />

      <AppShell activeTab={activeTab} onSelectTab={selectTab}>
        {currentView.type === 'tab' ? (
          currentView.tab === 'home' ? (
            <HomePage
              feed={homeFeed}
              loading={feedLoading}
              error={feedError}
              onRetry={() => loadFeed(true)}
              onOpenPlaylist={(pl) => pushView({ type: 'online-playlist', id: pl.id })}
              onOpenTrackMenu={(track) => setMenuState({ track })}
              onBrowseMood={handleBrowseMood}
            />
          ) : currentView.tab === 'search' ? (
            <SearchPage
              initialQuery={searchSeed}
              onOpenArtist={(id) => pushView({ type: 'artist', id })}
              onOpenAlbum={(id) => pushView({ type: 'album', id })}
              onOpenPlaylist={(id) => pushView({ type: 'online-playlist', id })}
              onOpenTrackMenu={(track) => setMenuState({ track })}
            />
          ) : currentView.tab === 'library' ? (
            <LibraryPage
              onOpenSmartCollection={(kind) => pushView({ type: 'smart-collection', kind })}
              onOpenPlaylist={(pl) => pushView({ type: 'user-playlist', id: pl.id })}
              onOpenArtist={(id) => pushView({ type: 'artist', id })}
            />
          ) : (
            <SettingsPage
              onCheckUpdate={handleCheckUpdate}
              checkingUpdate={checkingUpdate}
              updateMessage={updateMessage}
            />
          )
        ) : (
          <DetailPage
            view={currentView}
            onBack={goBack}
            onOpenAlbum={(id) => pushView({ type: 'album', id })}
            onOpenTrackMenu={(track, onRemove) => setMenuState({ track, onRemove })}
          />
        )}
      </AppShell>

      <NowPlaying />
      <AuthModal />
      <TrackMenu
        track={menuState.track}
        isLiked={menuState.track ? isLiked(menuState.track.id) : false}
        playlists={playlists}
        onClose={() => setMenuState({ track: null })}
        onToggleLike={toggleLike}
        onPlayNext={playNextInQueue}
        onAddToQueue={addToQueue}
        onAddToPlaylist={addTrackToPlaylist}
        onCreatePlaylistAndAdd={(name, track) => createPlaylist(name, '', [track])}
        onOpenArtist={(id) => pushView({ type: 'artist', id })}
        onOpenAlbum={(id) => pushView({ type: 'album', id })}
        onRemoveFromPlaylist={menuState.onRemove}
      />
    </>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <LibraryProvider>
        <PlayerProvider>
          <AppContent />
        </PlayerProvider>
      </LibraryProvider>
    </AuthProvider>
  );
}
