import { useEffect, useState, type ChangeEvent } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2 } from 'lucide-react';
import type { HeroSlide } from '../types/content';
import { resolveImageUrl } from '../lib/image';
import { uploadImage } from '../lib/api';

interface HeroTabProps {
  slides: HeroSlide[];
  onSaveSlides: (next: HeroSlide[]) => Promise<void>;
}

const CTA_PRESETS = [
  { label: 'Showroom', href: '/showroom' },
  { label: 'Outlet', href: '/outlet' },
  { label: 'Cucine', href: '/ambienti/cucine' },
  { label: 'Zona Giorno', href: '/ambienti/zona-giorno' },
  { label: 'Divani', href: '/ambienti/divani' },
  { label: 'Zona Notte', href: '/ambienti/zona-notte' },
  { label: 'Camerette', href: '/ambienti/camerette' },
  { label: 'Bagni', href: '/ambienti/bagni' },
  { label: 'Progettazione', href: '/progettazione' },
  { label: 'Contatti', href: '/contatti' },
];

export function HeroTab({ slides, onSaveSlides }: HeroTabProps) {
  const [draft, setDraft] = useState<HeroSlide[]>(slides);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setDraft(slides);
    setDirty(false);
  }, [slides]);

  const updateSlide = (id: string, patch: Partial<HeroSlide>) => {
    setDraft((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    setDirty(true);
  };

  const moveSlide = (index: number, delta: -1 | 1) => {
    setDraft((prev) => {
      const nextIdx = index + delta;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
    setDirty(true);
  };

  const addSlide = () => {
    const newSlide: HeroSlide = {
      id: `slide-${Date.now()}`,
      title: 'Nuova slide',
      subtitle: '',
      verticalCaption: 'DE GREGORIO SPACES · VIA CASILINA 40',
      ctaLabel: 'Scopri di più',
      ctaHref: '/showroom',
      image: '/images/home/hero-living.jpg',
      imageAlt: 'Showroom De Gregorio Spaces',
    };
    setDraft((prev) => [...prev, newSlide]);
    setDirty(true);
  };

  const removeSlide = (id: string) => {
    if (draft.length <= 1) return;
    setDraft((prev) => prev.filter((s) => s.id !== id));
    setDirty(true);
  };

  const handleImageUpload = async (id: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploadingId(id);
    try {
      const url = await uploadImage(file);
      updateSlide(id, { image: url });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore caricamento immagine.');
    } finally {
      setUploadingId(null);
      e.target.value = '';
    }
  };

  const handleSave = async () => {
    setError('');
    setSaving(true);
    try {
      await onSaveSlides(draft);
      setDirty(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore durante il salvataggio.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[var(--color-hairline)] bg-white p-4">
        <div>
          <p className="font-mono-label text-[10px] text-[var(--color-accent-warm)]">
            Homepage · Slider principale
          </p>
          <p className="mt-0.5 text-sm text-[var(--color-muted)]">
            Modifica foto, testi e ordine delle slide iniziali del sito.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={addSlide} className="btn-outline">
            <Plus className="h-3.5 w-3.5" />
            <span>Aggiungi slide</span>
          </button>
          <button
            type="button"
            disabled={!dirty || saving || Boolean(uploadingId)}
            onClick={handleSave}
            className="btn-primary"
          >
            {saving ? 'Salvataggio...' : 'Salva modifiche Hero'}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <div className="space-y-4">
        {draft.map((slide, idx) => {
          const isUploading = uploadingId === slide.id;
          return (
            <div
              key={slide.id}
              className="border border-[var(--color-hairline)] bg-white p-5"
            >
              <div className="mb-4 flex items-center justify-between border-b border-[var(--color-hairline)] pb-3">
                <div className="flex items-center gap-3">
                  <span className="font-mono-label bg-[var(--color-canvas)] px-2 py-1 text-[11px] text-[var(--color-primary)]">
                    0{idx + 1}
                  </span>
                  <h3 className="text-sm font-medium text-[var(--color-primary)]">
                    {slide.title || 'Slide senza titolo'}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveSlide(idx, -1)}
                    aria-label="Sposta slide su"
                    className="cursor-pointer border border-[var(--color-stone-border)] p-1.5 text-[var(--color-muted)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === draft.length - 1}
                    onClick={() => moveSlide(idx, 1)}
                    aria-label="Sposta slide giù"
                    className="cursor-pointer border border-[var(--color-stone-border)] p-1.5 text-[var(--color-muted)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  {draft.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSlide(slide.id)}
                      aria-label="Rimuovi slide"
                      className="ml-1 cursor-pointer border border-[var(--color-stone-border)] p-1.5 text-[var(--color-muted)] hover:border-red-300 hover:text-[var(--color-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Image preview + upload */}
                <div className="space-y-3 lg:col-span-4">
                  <div className="aspect-[16/10] overflow-hidden border border-[var(--color-hairline)] bg-[var(--color-stone)]">
                    {slide.image ? (
                      <img
                        src={resolveImageUrl(slide.image)}
                        alt={slide.imageAlt || slide.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-[var(--color-muted)]">
                        Nessuna foto
                      </div>
                    )}
                  </div>
                  <label className="btn-outline w-full cursor-pointer">
                    {isUploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5" />
                    )}
                    <span>{isUploading ? 'Caricamento...' : 'Cambia foto'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isUploading}
                      onChange={(e) => handleImageUpload(slide.id, e)}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Fields */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
                  <div className="sm:col-span-2">
                    <label className="field-label">Titolo principale</label>
                    <input
                      type="text"
                      value={slide.title}
                      onChange={(e) => updateSlide(slide.id, { title: e.target.value })}
                      className="field-input"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="field-label">Sottotitolo</label>
                    <textarea
                      rows={2}
                      value={slide.subtitle}
                      onChange={(e) => updateSlide(slide.id, { subtitle: e.target.value })}
                      className="field-input py-2"
                    />
                  </div>

                  <div>
                    <label className="field-label">Testo pulsante (CTA)</label>
                    <input
                      type="text"
                      value={slide.ctaLabel}
                      onChange={(e) => updateSlide(slide.id, { ctaLabel: e.target.value })}
                      className="field-input"
                    />
                  </div>

                  <div>
                    <label className="field-label">Pagina di destinazione</label>
                    <select
                      value={
                        CTA_PRESETS.some((p) => p.href === slide.ctaHref)
                          ? slide.ctaHref
                          : '__custom__'
                      }
                      onChange={(e) => {
                        if (e.target.value !== '__custom__') {
                          updateSlide(slide.id, { ctaHref: e.target.value });
                        }
                      }}
                      className="field-input"
                    >
                      {CTA_PRESETS.map((preset) => (
                        <option key={preset.href} value={preset.href}>
                          {preset.label} ({preset.href})
                        </option>
                      ))}
                      {!CTA_PRESETS.some((p) => p.href === slide.ctaHref) && (
                        <option value="__custom__">{slide.ctaHref}</option>
                      )}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="field-label">Didascalia laterale (maiuscolo)</label>
                    <input
                      type="text"
                      value={slide.verticalCaption}
                      onChange={(e) =>
                        updateSlide(slide.id, { verticalCaption: e.target.value })
                      }
                      className="field-input font-mono text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
