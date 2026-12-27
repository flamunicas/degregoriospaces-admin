import { useEffect, useState, type FormEvent } from 'react';
import type { EditableSiteInfo } from '../types/content';

interface ShowroomTabProps {
  siteInfo: EditableSiteInfo;
  onSaveSiteInfo: (next: EditableSiteInfo) => Promise<void>;
}

export function ShowroomTab({ siteInfo, onSaveSiteInfo }: ShowroomTabProps) {
  const [draft, setDraft] = useState<EditableSiteInfo>(siteInfo);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setDraft(siteInfo);
    setDirty(false);
  }, [siteInfo]);

  const updateInfo = (patch: Partial<EditableSiteInfo>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  };

  const updateAnnouncement = (patch: Partial<EditableSiteInfo['announcement']>) => {
    setDraft((prev) => ({
      ...prev,
      announcement: { ...prev.announcement, ...patch },
    }));
    setDirty(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    const digits = draft.phoneDisplay.replace(/[^0-9+]/g, '');
    const normalizedPhoneHref = digits
      ? `tel:${digits.startsWith('+') ? digits : `+39${digits}`}`
      : draft.phoneHref;

    const normalizedEmail = draft.email.trim();
    const normalizedEmailHref = normalizedEmail ? `mailto:${normalizedEmail}` : draft.emailHref;

    try {
      await onSaveSiteInfo({
        ...draft,
        phoneDisplay: draft.phoneDisplay.trim(),
        phoneHref: normalizedPhoneHref,
        email: normalizedEmail,
        emailHref: normalizedEmailHref,
        hoursNote: draft.hoursNote.trim(),
        parkingNote: draft.parkingNote.trim(),
        announcement: {
          enabled: draft.announcement.enabled,
          text: draft.announcement.text.trim(),
          linkLabel: draft.announcement.linkLabel?.trim() || '',
          linkHref: draft.announcement.linkHref?.trim() || '',
        },
      });
      setDirty(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore durante il salvataggio.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div
          role="alert"
          className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Avviso temporaneo in alto */}
      <section className="border border-[var(--color-hairline)] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--color-hairline)] pb-4">
          <div>
            <p className="font-mono-label text-[10px] text-[var(--color-accent-warm)]">
              Barra superiore del sito
            </p>
            <h2 className="mt-0.5 text-lg font-medium text-[var(--color-primary)]">
              Avviso temporaneo (chiusure festive, promozioni)
            </h2>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 border border-[var(--color-stone-border)] bg-[var(--color-canvas)] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.1em]">
            <input
              type="checkbox"
              checked={draft.announcement.enabled}
              onChange={(e) => updateAnnouncement({ enabled: e.target.checked })}
              className="h-4 w-4 accent-[var(--color-primary)]"
            />
            <span>{draft.announcement.enabled ? 'Attivo sul sito' : 'Spento'}</span>
          </label>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="ann-text" className="field-label">
              Testo dell’avviso
            </label>
            <input
              id="ann-text"
              type="text"
              value={draft.announcement.text}
              onChange={(e) => updateAnnouncement({ text: e.target.value })}
              placeholder="Es. Chiusura estiva dal 10 al 20 agosto · Riapriamo giovedì 21 agosto"
              className="field-input"
            />
          </div>

          <div>
            <label htmlFor="ann-link-label" className="field-label">
              Testo link (opzionale)
            </label>
            <input
              id="ann-link-label"
              type="text"
              value={draft.announcement.linkLabel || ''}
              onChange={(e) => updateAnnouncement({ linkLabel: e.target.value })}
              placeholder="Es. Scopri l’Outlet"
              className="field-input"
            />
          </div>

          <div>
            <label htmlFor="ann-link-href" className="field-label">
              Destinazione link (opzionale)
            </label>
            <input
              id="ann-link-href"
              type="text"
              value={draft.announcement.linkHref || ''}
              onChange={(e) => updateAnnouncement({ linkHref: e.target.value })}
              placeholder="Es. /outlet oppure /contatti"
              className="field-input"
            />
          </div>
        </div>

        {/* Live Preview */}
        {draft.announcement.enabled && draft.announcement.text.trim() && (
          <div className="mt-5">
            <p className="field-label">Anteprima sul sito pubblico</p>
            <div className="bg-[var(--color-primary)] px-4 py-2.5 text-center text-xs tracking-[0.04em] text-white">
              <span>{draft.announcement.text.trim()}</span>
              {draft.announcement.linkLabel?.trim() && (
                <span className="ml-2 underline underline-offset-4">
                  {draft.announcement.linkLabel.trim()}
                </span>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Info Showroom & Contatti */}
      <section className="border border-[var(--color-hairline)] bg-white p-6">
        <div className="border-b border-[var(--color-hairline)] pb-4">
          <p className="font-mono-label text-[10px] text-[var(--color-accent-warm)]">
            Contatti & Orari
          </p>
          <h2 className="mt-0.5 text-lg font-medium text-[var(--color-primary)]">
            Informazioni Showroom
          </h2>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="site-phone" className="field-label">
              Telefono showroom
            </label>
            <input
              id="site-phone"
              type="text"
              value={draft.phoneDisplay}
              onChange={(e) => updateInfo({ phoneDisplay: e.target.value })}
              placeholder="0823 905 078"
              className="field-input"
            />
          </div>

          <div>
            <label htmlFor="site-email" className="field-label">
              Email contatti
            </label>
            <input
              id="site-email"
              type="email"
              value={draft.email}
              onChange={(e) => updateInfo({ email: e.target.value })}
              placeholder="info@degregoriospaces.it"
              className="field-input"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="site-hours" className="field-label">
              Orari di apertura
            </label>
            <input
              id="site-hours"
              type="text"
              value={draft.hoursNote}
              onChange={(e) => updateInfo({ hoursNote: e.target.value })}
              placeholder="Lun – Sab · 09:30–13:00 / 16:00–20:00"
              className="field-input"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="site-parking" className="field-label">
              Nota parcheggio / accoglienza
            </label>
            <input
              id="site-parking"
              type="text"
              value={draft.parkingNote}
              onChange={(e) => updateInfo({ parkingNote: e.target.value })}
              className="field-input"
            />
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button type="submit" disabled={!dirty || saving} className="btn-primary">
          {saving ? 'Salvataggio...' : 'Salva impostazioni Showroom'}
        </button>
      </div>
    </form>
  );
}
