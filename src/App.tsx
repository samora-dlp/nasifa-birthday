import { useCallback, useEffect, useState } from 'react';
import { PublicSiteExperience } from './components/PublicSiteExperience';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminLoginModal } from './components/admin/AdminLoginModal';
import { birthdayContent } from './data/birthdayContent';
import type { BirthdayCMSContent } from './data/birthdayContent';

interface AdminSessionState {
  token: string;
  expiresAt: number;
  envControlled: boolean;
}

export default function App() {
  const [publishedContent, setPublishedContent] = useState<BirthdayCMSContent>(birthdayContent);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminSession, setAdminSession] = useState<AdminSessionState | null>(null);
  const [viewMode, setViewMode] = useState<'public' | 'admin'>('public');

  useEffect(() => {
    let active = true;
    fetch('/api/content')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.content) return;
        setPublishedContent(data.content as BirthdayCMSContent);
      })
      .catch(() => {
        // Keep bundled defaults if server endpoint is temporarily unreachable
      });

    return () => {
      active = false;
    };
  }, []);

  const handleAuthenticated = useCallback(
    (token: string, expiresAt: number, envControlled: boolean) => {
      setAdminSession({ token, expiresAt, envControlled });
      setShowAdminLogin(false);
      setViewMode('admin');
    },
    []
  );

  const handleLogout = useCallback(async () => {
    if (adminSession?.token) {
      fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminSession.token}` },
      }).catch(() => {});
    }
    setAdminSession(null);
    setViewMode('public');
  }, [adminSession]);

  const handleSessionExpired = useCallback(() => {
    setAdminSession(null);
    setViewMode('public');
    setShowAdminLogin(true);
  }, []);

  if (viewMode === 'admin' && adminSession) {
    return (
      <AdminDashboard
        authToken={adminSession.token}
        expiresAt={adminSession.expiresAt}
        envControlled={adminSession.envControlled}
        onSessionExpired={handleSessionExpired}
        onLogout={handleLogout}
        onExitToPublic={() => setViewMode('public')}
        onPublishedUpdate={(nextPublished) => setPublishedContent(nextPublished)}
      />
    );
  }

  return (
    <>
      <PublicSiteExperience
        content={publishedContent}
        onTriggerHiddenAdmin={() => {
          if (adminSession && adminSession.expiresAt > Date.now()) {
            setViewMode('admin');
          } else {
            setShowAdminLogin(true);
          }
        }}
      />

      {showAdminLogin && (
        <AdminLoginModal
          onAuthenticated={handleAuthenticated}
          onClose={() => setShowAdminLogin(false)}
        />
      )}
    </>
  );
}
