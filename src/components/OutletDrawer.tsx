import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import {
  OUTLET_CATEGORIES,
  OUTLET_STATUS_LABELS,
  getDiscountPercent,
  slugify,
  type OutletCategory,
  type OutletProduct,
  type OutletStatus,
} from '../types/content';
import { resolveImageUrl } from '../lib/image';
import { uploadImage } from '../lib/api';

interface OutletDrawerProps {
  product: OutletProduct | null;
  isNew: boolean;
  existingSlugs: string[];
  onClose: () => void;
  onSave: (product: OutletProduct) => Promise<void>;
  onDelete?: (slug: string) => Promise<void>;
}

function emptyProduct(): OutletProduct {
  return {
    slug: '',
    title: '',
    brand: '',
    category: 'Cucine',
    listPrice: null,
    outletPrice: null,
    summary: '',
    dimensions: '',
    specs: [],
    images: [],
    featured: false,
    status: 'available',
  };
}

export function OutletDrawer({
  product,
  isNew,
  existingSlugs,
  onClose,
  onSave,
  onDelete,
}: OutletDrawerProps) {
  const initial = product ?? emptyProduct();

  const [title, setTitle] = useState(initial.title);
  const [brand, setBrand] = useState(initial.brand);
  const [category, setCategory] = useState<OutletCategory>(initial.category);
  const [status, setStatus] = useState<OutletStatus>(initial.status || 'available');
  const [featured, setFeatured] = useState(Boolean(initial.featured));
  const [listPriceStr, setListPriceStr] = useState(
    initial.listPrice !== null ? String(initial.listPrice) : '',
  );
  const [outletPriceStr, setOutletPriceStr] = useState(
    initial.outletPrice !== null ? String(initial.outletPrice) : '',
  );
  const [dimensions, setDimensions] = useState(initial.dimensions);
  const [summary, setSummary] = useState(initial.summary);
  const [specsText, setSpecsText] = useState(initial.specs.join('\n'));
  const [images, setImages] = useState<string[]>(initial.images);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [onClose, saving]);

  const parsedListPrice = parsePrice(listPriceStr);
  const parsedOutletPrice = parsePrice(outletPriceStr);
  const discount = getDiscountPercent(parsedListPrice, parsedOutletPrice);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setError('');
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const url = await uploadImage(file);
        uploaded.push(url);
      }
      setImages((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore caricamento foto.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const moveImage = (index: number, delta: -1 | 1) => {
    setImages((prev) => {
      const nextIndex = index + delta;
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, item);
      return copy;
    });
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Inserisci il nome del prodotto.');
      return;
    }
    if (!brand.trim()) {
      setError('Inserisci il brand o la provenienza (es. Stosa Cucine, Made in Italy).');
      return;
    }

    let slug = initial.slug;
    if (isNew || !slug) {
      const base = slugify(title) || `prodotto-${Date.now()}`;
      slug = base;
      let counter = 2;
      while (existingSlugs.includes(slug)) {
        slug = `${base}-${counter}`;
        counter += 1;
      }
    }

    const specs = specsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    setError('');
    setSaving(true);
    try {
      await onSave({
        slug,
        title: title.trim(),
        brand: brand.trim(),
        category,
        listPrice: parsedListPrice,
        outletPrice: parsedOutletPrice,
        summary: summary.trim(),
        dimensions: dimensions.trim(),
        specs,
        images,
        featured,
        status,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore durante il salvataggio.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete || !initial.slug) return;
    setSaving(true);
    setError('');
    try {
      await onDelete(initial.slug);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore durante l’eliminazione.');
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? 'Nuovo prodotto Outlet' : `Modifica ${initial.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-[var(--color-hairline)] bg-white">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[var(--color-hairline)] px-6 py-4">
          <div>
            <p className="font-mono-label text-[10px] text-[var(--color-accent-warm)]">
              {isNew ? 'Nuova proposta' : 'Modifica prodotto'}
            </p>
            <h2 className="mt-0.5 text-lg font-medium text-[var(--color-primary)]">
              {isNew ? 'Aggiungi prodotto Outlet' : initial.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Chiudi pannello"
            className="cursor-pointer border border-transparent p-2 text-[var(--color-muted)] hover:border-[var(--color-stone-border)] hover:text-[var(--color-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form id="outlet-product-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-6">
          <div className="space-y-6">
            {error && (
              <div
                role="alert"
                className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {/* Identità prodotto */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="prod-title" className="field-label">
                  Nome prodotto *
                </label>
                <input
                  id="prod-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Es. Cucina IMAB Concept mod. Piana"
                  className="field-input"
                />
              </div>

              <div>
                <label htmlFor="prod-brand" className="field-label">
                  Brand / Produttore *
                </label>
                <input
                  id="prod-brand"
                  type="text"
                  required
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Es. Stosa Cucine, Fasolin, Made in Italy"
                  className="field-input"
                />
              </div>

              <div>
                <label htmlFor="prod-category" className="field-label">
                  Categoria
                </label>
                <select
                  id="prod-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as OutletCategory)}
                  className="field-input"
                >
                  {OUTLET_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Stato e Visibilità */}
            <div className="grid grid-cols-1 gap-4 border border-[var(--color-hairline)] bg-[var(--color-canvas)] p-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prod-status" className="field-label">
                  Stato sul sito pubblico
                </label>
                <select
                  id="prod-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as OutletStatus)}
                  className="field-input"
                >
                  {(Object.keys(OUTLET_STATUS_LABELS) as OutletStatus[]).map((key) => (
                    <option key={key} value={key}>
                      {OUTLET_STATUS_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end pb-1.5">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[var(--color-primary)]">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="h-4 w-4 accent-[var(--color-primary)]"
                  />
                  <span>Mostra in evidenza in Homepage</span>
                </label>
              </div>
            </div>

            {/* Prezzi */}
            <div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="prod-list-price" className="field-label">
                    Prezzo di listino (€)
                  </label>
                  <input
                    id="prod-list-price"
                    type="text"
                    inputMode="decimal"
                    value={listPriceStr}
                    onChange={(e) => setListPriceStr(e.target.value)}
                    placeholder="Lascia vuoto per trattativa in showroom"
                    className="field-input"
                  />
                </div>
                <div>
                  <label htmlFor="prod-outlet-price" className="field-label">
                    Prezzo Outlet (€)
                  </label>
                  <input
                    id="prod-outlet-price"
                    type="text"
                    inputMode="decimal"
                    value={outletPriceStr}
                    onChange={(e) => setOutletPriceStr(e.target.value)}
                    placeholder="Es. 8500"
                    className="field-input"
                  />
                </div>
              </div>
              {discount !== null && (
                <p className="font-mono-label mt-2 text-[11px] text-[var(--color-accent-warm)]">
                  Sconto calcolato automaticamente: -{discount}%
                </p>
              )}
            </div>

            {/* Misure & Descrizione */}
            <div className="space-y-4">
              <div>
                <label htmlFor="prod-dimensions" className="field-label">
                  Dimensioni
                </label>
                <input
                  id="prod-dimensions"
                  type="text"
                  value={dimensions}
                  onChange={(e) => setDimensions(e.target.value)}
                  placeholder="Es. L.330 × H.216 cm"
                  className="field-input"
                />
              </div>

              <div>
                <label htmlFor="prod-summary" className="field-label">
                  Descrizione breve
                </label>
                <textarea
                  id="prod-summary"
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Breve presentazione del prodotto esposto in showroom..."
                  className="field-input py-2.5"
                />
              </div>

              <div>
                <label htmlFor="prod-specs" className="field-label">
                  Caratteristiche / Specifiche (una per riga)
                </label>
                <textarea
                  id="prod-specs"
                  rows={4}
                  value={specsText}
                  onChange={(e) => setSpecsText(e.target.value)}
                  placeholder={'Struttura in legno massello\nElettrodomestici inclusi\nPronta consegna'}
                  className="field-input py-2.5 font-normal"
                />
              </div>
            </div>

            {/* Gestione Foto */}
            <div className="border-t border-[var(--color-hairline)] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="field-label mb-0">Foto prodotto ({images.length})</span>
                  <p className="text-xs text-[var(--color-muted)]">
                    La prima foto è l’immagine di copertina. Le foto vengono compresse automaticamente.
                  </p>
                </div>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="btn-outline"
                  >
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5" />
                    )}
                    <span>{uploading ? 'Compressione...' : 'Carica foto'}</span>
                  </button>
                </div>
              </div>

              {images.length === 0 ? (
                <div className="mt-4 border border-dashed border-[var(--color-stone-border)] bg-[var(--color-canvas)] px-4 py-8 text-center text-sm text-[var(--color-muted)]">
                  Nessuna foto caricata. Usa “Carica foto” da PC o smartphone.
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {images.map((img, idx) => (
                    <div
                      key={`${img.slice(0, 32)}-${idx}`}
                      className="group relative border border-[var(--color-hairline)] bg-[var(--color-canvas)]"
                    >
                      <div className="aspect-[4/3] overflow-hidden bg-[var(--color-stone)]">
                        <img
                          src={resolveImageUrl(img)}
                          alt={`Foto ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      {idx === 0 && (
                        <span className="font-mono-label absolute top-1.5 left-1.5 bg-[var(--color-primary)] px-1.5 py-0.5 text-[9px] text-white">
                          Copertina
                        </span>
                      )}
                      <div className="flex items-center justify-between border-t border-[var(--color-hairline)] bg-white px-2 py-1.5">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveImage(idx, -1)}
                            aria-label="Sposta foto prima"
                            className="cursor-pointer p-1 text-[var(--color-muted)] hover:text-[var(--color-primary)] disabled:opacity-30"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === images.length - 1}
                            onClick={() => moveImage(idx, 1)}
                            aria-label="Sposta foto dopo"
                            className="cursor-pointer p-1 text-[var(--color-muted)] hover:text-[var(--color-primary)] disabled:opacity-30"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          aria-label="Rimuovi foto"
                          className="cursor-pointer p-1 text-[var(--color-muted)] hover:text-[var(--color-danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Zona Eliminazione */}
            {!isNew && onDelete && (
              <div className="border-t border-[var(--color-hairline)] pt-5">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="btn-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Elimina prodotto</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 border border-red-200 bg-red-50 px-4 py-3">
                    <p className="text-sm text-red-800">
                      Confermi l’eliminazione definitiva di questo prodotto?
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="btn-outline"
                      >
                        Annulla
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleDelete}
                        className="btn-danger border-red-600 bg-red-600 text-white hover:bg-red-700"
                      >
                        Sì, elimina
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </form>

        {/* Drawer Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-[var(--color-hairline)] bg-[var(--color-canvas)] px-6 py-4">
          <button type="button" onClick={onClose} disabled={saving} className="btn-outline">
            Annulla
          </button>
          <button
            type="submit"
            form="outlet-product-form"
            disabled={saving || uploading}
            className="btn-primary"
          >
            {saving ? 'Salvataggio...' : isNew ? 'Pubblica prodotto' : 'Salva modifiche'}
          </button>
        </div>
      </div>
    </div>
  );
}

function parsePrice(raw: string): number | null {
  const cleaned = raw.trim().replace(/\./g, '').replace(',', '.');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 0 ? num : null;
}
