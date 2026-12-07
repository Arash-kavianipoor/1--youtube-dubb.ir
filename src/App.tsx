import React, { useState, useEffect } from 'react';
import { DubbingView } from './DubbingView.tsx';
import { GuidePage } from './components/GuidePage.tsx';
import { UserDashboardPage } from './pages/UserDashboardPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { TranslationsHistoryPage } from './pages/TranslationsHistoryPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { SupportPage } from './pages/SupportPage.tsx';
import { MobileFloatingMenu } from './components/MobileFloatingMenu.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { StartupWarningModal } from './components/StartupWarningModal.tsx';
import { SavedTranslationRecord } from './types/auth.ts';
import { SecretAdminLoginPage } from './pages/SecretAdminLoginPage.tsx';

export type ViewMode = 'dubbing' | 'guide' | 'dashboard' | 'admin' | 'history' | 'auth' | 'support' | 'arash';

const getViewFromLocation = (): ViewMode => {
  if (typeof window === 'undefined') return 'dubbing';
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path.startsWith('/arash') || hash === '#arash') return 'arash';
  if (path.startsWith('/admin') || hash === '#admin') return 'admin';
  if (path.startsWith('/dashboard') || hash === '#dashboard') return 'dashboard';
  if (path.startsWith('/history') || path.startsWith('/projects') || hash === '#history' || hash === '#projects') return 'history';
  if (path.startsWith('/guide') || hash === '#guide') return 'guide';
  if (path.startsWith('/auth') || path.startsWith('/login') || path.startsWith('/register') || hash === '#auth' || hash === '#login' || hash === '#register') return 'auth';
  if (path.startsWith('/support') || path.startsWith('/contact') || hash === '#support' || hash === '#contact') return 'support';
  return 'dubbing';
};

export default function App() {
  const [currentView, setCurrentView] = useState<ViewMode>(getViewFromLocation);
  const [selectedProject, setSelectedProject] = useState<SavedTranslationRecord | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isStartupWarningOpen, setIsStartupWarningOpen] = useState(false);

  useEffect(() => {
    const normalizeAndSync = () => {
      if (typeof window === 'undefined') return;
      const targetView = getViewFromLocation();
      const cleanPath = targetView === 'dubbing' ? '/' : `/${targetView}`;

      // Clean up any legacy or malformed hash and sync canonical URL safely (compatible with sandboxed iframes)
      try {
        if (window.location.hash || (window.location.pathname !== cleanPath && window.location.pathname !== '/login' && window.location.pathname !== '/register')) {
          if (window.history && window.history.replaceState) {
            window.history.replaceState(null, '', cleanPath);
          }
        }
      } catch (err) {
        // Silently ignore history security restrictions in preview iframes
      }

      setCurrentView(targetView);
    };

    // Normalize immediately on load
    normalizeAndSync();

    const handlePopState = () => {
      normalizeAndSync();
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const navigateTo = (view: ViewMode) => {
    setCurrentView(view);
    const targetPath = view === 'dubbing' ? '/' : `/${view}`;
    if (typeof window !== 'undefined') {
      try {
        if (window.location.pathname !== targetPath || window.location.hash) {
          if (window.history && window.history.pushState) {
            window.history.pushState(null, '', targetPath);
          }
        }
      } catch (err) {
        // Silently ignore history security restrictions in preview iframes
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {currentView === 'guide' && (
        <GuidePage
          onBackToHome={() => navigateTo('dubbing')}
          onNavigateToDubbing={() => navigateTo('dubbing')}
        />
      )}

      {currentView === 'dashboard' && (
        <UserDashboardPage
          onNavigateHome={() => navigateTo('dubbing')}
          onNavigateDubbing={() => navigateTo('dubbing')}
          onNavigateAdmin={() => navigateTo('admin')}
          onNavigateHistory={() => navigateTo('history')}
          onNavigateGuide={() => navigateTo('guide')}
          onRequestLogin={() => navigateTo('auth')}
        />
      )}

      {currentView === 'arash' && (
        <SecretAdminLoginPage
          onNavigateHome={() => navigateTo('dubbing')}
          onNavigateAdmin={() => navigateTo('admin')}
        />
      )}

      {currentView === 'admin' && (
        <AdminDashboardPage
          onNavigateHome={() => navigateTo('dubbing')}
          onNavigateDubbing={() => navigateTo('dubbing')}
          onNavigateUserDashboard={() => navigateTo('dashboard')}
          onNavigateHistory={() => navigateTo('history')}
          onOpenAdminLoginModal={() => navigateTo('arash')}
        />
      )}

      {currentView === 'history' && (
        <TranslationsHistoryPage
          onNavigateHome={() => navigateTo('dubbing')}
          onNavigateDubbing={() => navigateTo('dubbing')}
          onNavigateUserDashboard={() => navigateTo('dashboard')}
          onSelectProjectForDubbing={(record) => {
            setSelectedProject(record);
            navigateTo('dubbing');
          }}
        />
      )}

      {currentView === 'auth' && (
        <AuthPage
          onNavigateHome={() => navigateTo('dubbing')}
          onNavigateDashboard={() => navigateTo('dashboard')}
          onNavigateAdmin={() => navigateTo('admin')}
          onNavigateGuide={() => navigateTo('guide')}
        />
      )}

      {currentView === 'support' && (
        <SupportPage
          onNavigateHome={() => navigateTo('dubbing')}
          onNavigateGuide={() => navigateTo('guide')}
          onNavigateAuth={() => navigateTo('auth')}
          onNavigateDashboard={() => navigateTo('dashboard')}
          onNavigateHistory={() => navigateTo('history')}
        />
      )}

      {currentView === 'dubbing' && (
        <DubbingView
          onNavigateToGuide={() => navigateTo('guide')}
          onNavigateToDashboard={() => navigateTo('dashboard')}
          onNavigateToAdmin={() => navigateTo('admin')}
          onNavigateToHistory={() => navigateTo('history')}
          onNavigateToAuth={() => navigateTo('auth')}
          initialProject={selectedProject}
          onClearInitialProject={() => setSelectedProject(null)}
        />
      )}

      {/* Floating Menu for Mobile and Tablet Viewports */}
      <MobileFloatingMenu
        currentView={currentView}
        onNavigate={navigateTo}
        onOpenStartupWarning={() => setIsStartupWarningOpen(true)}
        onOpenAuth={() => navigateTo('auth')}
      />

      {/* Global Auth Modal for specific quick triggers if needed */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={() => {
          setIsAuthModalOpen(false);
          navigateTo('dashboard');
        }}
      />

      {/* Global Startup Warning & Guidelines Modal for specific triggers */}
      <StartupWarningModal
        isOpen={isStartupWarningOpen}
        onClose={() => setIsStartupWarningOpen(false)}
        onOpenGuide={() => {
          setIsStartupWarningOpen(false);
          navigateTo('guide');
        }}
      />
    </>
  );
}
