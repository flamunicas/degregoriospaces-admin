import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Loader2,
  LogOut,
  RotateCcw,
} from 'lucide-react';
import {
  IS_REMOTE_API,
  clearSession,
  fetchContent,
  getStoredToken,
  resetLocalContent,
  saveContent,
} from './lib/api';
import type {
  EditableSiteInfo,
  HeroSlide,
  OutletProduct,
  SiteContentPayload,
} from './types/content';
import { LoginView } from './components/LoginView';
import { OutletTab } from './components/OutletTab';
import { HeroTab } from './components/HeroTab';
import { ShowroomTab } from './components/ShowroomTab';

type AdminTab = 'outlet' | 'hero' | 'showroom';
type SyncState = 'idle' | 'saving' | 'saved' | 'error';

const PUBLIC_SITE_URL =
  import.meta.env.VITE_PUBLIC_SITE_URL || 'https://degregoriospaces.netlify.app';

export default function App() {
  const [authenticated, setAuthenticated] = useState<boolean>(() => Boolean(getStoredToken()));
  const [activeTab, setActiveTab] = useState<AdminTab>('outlet');
  const [content, setContent] = useState<SiteContentPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [syncState, setSyncState] = useState<SyncState>('idle');
  const [toastError, setToastError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchContent();
      setContent(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Impossibile caricare i contenuti.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      void loadData();
    }
  }, [authenticated, loadData]);

  const handleLogout = () => {
    clearSession();
    setAuthenticated(false);
    setContent(null);
  };

  const persistUpdate = async (next: SiteContentPayload) => {
    setSyncState('saving');
    setToastError('');
    try {
      const saved = await saveContent(next);
      setContent(saved);
      setSyncState('saved');
      window.setTimeout(() => {
        setSyncState((prev) => (prev === 'saved' ? 'idle' : prev));
      }, 2400);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Errore durante il salvataggio.';
      setSyncState('error');
      setToastError(msg);
      if (msg.toLowerCase().includes('sessione scaduta')) {
        setAuthenticated(false);
      }
      throw err;
    }
  };

  const handleOutletChange = async (nextOutlet: OutletProduct[]) => {
    if (!content) return;
    await persistUpdate({ ...content, outlet: nextOutlet });
  };

  const handleHeroChange = async (nextSlides: HeroSlide[]) => {
    if (!content) return;
    await persistUpdate({ ...content, heroSlides: nextSlides });
  };

  const handleSiteInfoChange = async (nextSiteInfo: EditableSiteInfo) => {
    if (!content) return;
    await persistUpdate({ ...content, siteInfo: nextSiteInfo });
  };

  const handleExportJson = () => {
    if (!content) return;
    const blob = new Blob([JSON.stringify(content, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `degregoriospaces-content-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetLocal = () => {
    if (!window.confirm('Ripristinare i dati iniziali in locale?')) return;
    setContent(resetLocalContent());
    setSyncState('idle');
  };

  if (!authenticated) {
    return <LoginView onSuccess={() => setAuthenticated(true)} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-canvas)]">
      {/* Minimal Sticky Topbar */}
      <header className="sticky top-0 z-30 border-b border-[var(--color-hairline)] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-5 py-3.5 lg:px-8">
          <div className="flex items-center gap-3.5">
            <img
              src="/images/brand/logo-black.png"
              alt="De Gregorio Spaces"
              className="h-4 w-auto object-contain sm:h-5"
            />
            <span className="h-4 w-px bg-[var(--color-hairline)]" aria-hidden="true" />
            <span className="font-mono-label text-[11px] text-[var(--color-accent-warm)]">
              Admin
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {/* Sync indicator */}
            <div className="flex items-center gap-1.5 text-xs">
              {syncState === 'saving' && (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--color-muted)]" />
                  <span className="text-[var(--color-muted)]">Salvataggio...</span>
                </>
              )}
              {syncState === 'saved' && (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                  <span className="text-[var(--color-success)]">Salvato</span>
                </>
              )}
            </div>

            <a
              href={PUBLIC_SITE_URL}
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 text-xs font-medium text-[var(--color-muted)] transition-colors hover:text-[var(--color-primary)] sm:inline-flex"
            >
              <span>Sito pubblico</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={handleLogout}
              className="btn-outline min-h-[34px] px-3 py-1.5"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Esci</span>
            </button>
          </div>
        </div>

        {/* 3 Clean Tabs */}
        <nav
          aria-label="Sezioni gestione"
          className="mx-auto flex max-w-[1280px] gap-1 border-t border-[var(--color-hairline)] px-5 lg:px-8"
        >
          {(
            [
              ['outlet', `Outlet${content ? ` (${content.outlet.length})` : ''}`],
              ['hero', `Hero Homepage${content ? ` (${content.heroSlides.length})` : ''}`],
              ['showroom', 'Showroom & Avvisi'],
            ] as const
          ).map(([tabKey, label]) => {
            const active = activeTab === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                className={`relative cursor-pointer px-4 py-3 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                  active
                    ? 'text-[var(--color-primary)] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[var(--color-primary)]'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-primary)]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-5 py-6 lg:px-8 lg:py-8">
        {toastError && (
          <div
            role="alert"
            className="mb-5 flex items-center justify-between gap-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span>{toastError}</span>
            <button
              type="button"
              onClick={() => setToastError('')}
              className="cursor-pointer text-xs font-semibold uppercase tracking-wider underline"
            >
              Chiudi
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2.5 border border-[var(--color-hairline)] bg-white py-20 text-sm text-[var(--color-muted)]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Caricamento contenuti...</span>
          </div>
        ) : loadError ? (
          <div className="border border-red-200 bg-white p-8 text-center">
            <p className="text-sm text-red-700">{loadError}</p>
            <button type="button" onClick={loadData} className="btn-outline mt-4">
              Riprova
            </button>
          </div>
        ) : content ? (
          <>
            {activeTab === 'outlet' && (
              <OutletTab products={content.outlet} onChangeProducts={handleOutletChange} />
            )}
            {activeTab === 'hero' && (
              <HeroTab slides={content.heroSlides} onSaveSlides={handleHeroChange} />
            )}
            {activeTab === 'showroom' && (
              <ShowroomTab
                siteInfo={content.siteInfo}
                onSaveSiteInfo={handleSiteInfoChange}
              />
            )}
          </>
        ) : null}
      </main>

      {/* Discreet Utility Footer */}
      <footer className="border-t border-[var(--color-hairline)] bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs text-[var(--color-muted)] lg:px-8">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${IS_REMOTE_API ? 'bg-emerald-600' : 'bg-amber-500'}`}
            />
            <span>
              {IS_REMOTE_API
                ? 'Collegato al sito pubblico (Netlify Blobs)'
                : 'Modalità locale (salvataggio nel browser — configura VITE_API_BASE_URL per il sito live)'}
            </span>
          </div>

          <div className="flex items-center gap-4">
            {content && (
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex cursor-pointer items-center gap-1.5 hover:text-[var(--color-primary)]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Esporta JSON</span>
              </button>
            )}
            {!IS_REMOTE_API && (
              <button
                type="button"
                onClick={handleResetLocal}
                className="inline-flex cursor-pointer items-center gap-1.5 hover:text-[var(--color-primary)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Ripristina dati iniziali</span>
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
