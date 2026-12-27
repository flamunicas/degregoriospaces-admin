import { DEFAULT_CONTENT } from '../data/defaults';
import type { SiteContentPayload } from '../types/content';
import { compressImageFile } from './image';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const LOCAL_DEMO_PASSWORD = import.meta.env.VITE_LOCAL_DEMO_PASSWORD || 'admin';
const SESSION_TOKEN_KEY = 'dgs_admin_token';
const LOCAL_STORAGE_KEY = 'dgs_admin_content_v1';

export const IS_REMOTE_API = Boolean(API_BASE_URL);

export function getStoredToken(): string | null {
  try {
    return sessionStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function clearSession(): void {
  try {
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

function setSessionToken(token: string): void {
  sessionStorage.setItem(SESSION_TOKEN_KEY, token);
}

export async function login(password: string): Promise<void> {
  const cleanPassword = password.trim();
  if (!cleanPassword) {
    throw new Error('Inserisci la password.');
  }

  if (!IS_REMOTE_API) {
    if (cleanPassword !== LOCAL_DEMO_PASSWORD) {
      throw new Error('Password non corretta.');
    }
    setSessionToken('local-demo-session');
    return;
  }

  const res = await fetch(`${API_BASE_URL}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: cleanPassword }),
  });

  if (res.status === 401) {
    throw new Error('Password non corretta.');
  }
  if (!res.ok) {
    throw new Error('Impossibile contattare il server di accesso. Riprova tra poco.');
  }

  const data = (await res.json()) as { token?: string };
  if (!data.token) {
    throw new Error('Risposta di accesso non valida.');
  }
  setSessionToken(data.token);
}

export async function fetchContent(): Promise<SiteContentPayload> {
  if (!IS_REMOTE_API) {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        return normalizeContent(JSON.parse(raw) as Partial<SiteContentPayload>);
      }
    } catch {
      // fallback to defaults
    }
    return structuredClone(DEFAULT_CONTENT);
  }

  const res = await fetch(`${API_BASE_URL}/api/content`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error('Impossibile caricare i contenuti dal sito.');
  }

  const data = (await res.json()) as Partial<SiteContentPayload>;
  return normalizeContent(data);
}

export async function saveContent(payload: SiteContentPayload): Promise<SiteContentPayload> {
  const nextPayload: SiteContentPayload = {
    ...payload,
    updatedAt: new Date().toISOString(),
  };

  if (!IS_REMOTE_API) {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(nextPayload));
    } catch {
      throw new Error(
        'Spazio locale del browser esaurito (troppe foto in modalità demo). Collega le API Netlify per salvare su Netlify Blobs.',
      );
    }
    return nextPayload;
  }

  const token = getStoredToken();
  if (!token) {
    throw new Error('Sessione scaduta. Effettua nuovamente l’accesso.');
  }

  const res = await fetch(`${API_BASE_URL}/api/admin/content`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(nextPayload),
  });

  if (res.status === 401) {
    clearSession();
    throw new Error('Sessione scaduta. Effettua nuovamente l’accesso.');
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(errText || 'Errore durante il salvataggio. Riprova.');
  }

  return nextPayload;
}

export async function uploadImage(file: File): Promise<string> {
  const compressed = await compressImageFile(file);

  if (!IS_REMOTE_API) {
    return compressed.dataUrl;
  }

  const token = getStoredToken();
  if (!token) {
    throw new Error('Sessione scaduta. Effettua nuovamente l’accesso.');
  }

  const res = await fetch(`${API_BASE_URL}/api/admin/media`, {
    method: 'POST',
    headers: {
      'Content-Type': compressed.mimeType,
      Authorization: `Bearer ${token}`,
    },
    body: compressed.blob,
  });

  if (res.status === 401) {
    clearSession();
    throw new Error('Sessione scaduta. Effettua nuovamente l’accesso.');
  }
  if (!res.ok) {
    throw new Error('Errore durante il caricamento della foto. Riprova.');
  }

  const data = (await res.json()) as { url?: string };
  if (!data.url) {
    throw new Error('URL immagine non restituito dal server.');
  }
  return data.url;
}

export function resetLocalContent(): SiteContentPayload {
  localStorage.removeItem(LOCAL_STORAGE_KEY);
  return structuredClone(DEFAULT_CONTENT);
}

function normalizeContent(raw: Partial<SiteContentPayload>): SiteContentPayload {
  return {
    updatedAt: raw.updatedAt || DEFAULT_CONTENT.updatedAt,
    outlet: Array.isArray(raw.outlet)
      ? raw.outlet.map((item) => ({
          ...item,
          status: item.status || 'available',
          specs: Array.isArray(item.specs) ? item.specs : [],
          images: Array.isArray(item.images) ? item.images : [],
        }))
      : structuredClone(DEFAULT_CONTENT.outlet),
    heroSlides: Array.isArray(raw.heroSlides)
      ? raw.heroSlides
      : structuredClone(DEFAULT_CONTENT.heroSlides),
    siteInfo: {
      ...DEFAULT_CONTENT.siteInfo,
      ...(raw.siteInfo || {}),
      announcement: {
        ...DEFAULT_CONTENT.siteInfo.announcement,
        ...(raw.siteInfo?.announcement || {}),
      },
    },
  };
}
