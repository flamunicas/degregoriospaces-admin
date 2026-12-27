import { useMemo, useState } from 'react';
import { ChevronDown, Pencil, Plus, Search, Star } from 'lucide-react';
import {
  OUTLET_CATEGORIES,
  OUTLET_STATUS_LABELS,
  formatEuro,
  getDiscountPercent,
  type OutletCategory,
  type OutletProduct,
  type OutletStatus,
} from '../types/content';
import { resolveImageUrl } from '../lib/image';
import { OutletDrawer } from './OutletDrawer';

interface OutletTabProps {
  products: OutletProduct[];
  onChangeProducts: (next: OutletProduct[]) => Promise<void>;
}

const STATUS_DOT: Record<OutletStatus, string> = {
  available: 'bg-emerald-600',
  sold: 'bg-amber-600',
  hidden: 'bg-stone-400',
};

export function OutletTab({ products, onChangeProducts }: OutletTabProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Tutti' | OutletCategory>('Tutti');
  const [statusFilter, setStatusFilter] = useState<'all' | OutletStatus>('all');

  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);

  const counts = useMemo(() => {
    return {
      all: products.length,
      available: products.filter((p) => p.status === 'available').length,
      sold: products.filter((p) => p.status === 'sold').length,
      hidden: products.filter((p) => p.status === 'hidden').length,
    };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'Tutti' && p.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (q) {
        const hay = `${p.title} ${p.brand} ${p.category} ${p.dimensions}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, search, categoryFilter, statusFilter]);

  const editingProduct = useMemo(
    () => (editingSlug ? products.find((p) => p.slug === editingSlug) ?? null : null),
    [products, editingSlug],
  );

  const handleQuickStatus = async (slug: string, nextStatus: OutletStatus) => {
    const next = products.map((p) => (p.slug === slug ? { ...p, status: nextStatus } : p));
    await onChangeProducts(next);
  };

  const handleQuickFeatured = async (slug: string) => {
    const next = products.map((p) => (p.slug === slug ? { ...p, featured: !p.featured } : p));
    await onChangeProducts(next);
  };

  const handleSaveProduct = async (saved: OutletProduct) => {
    if (creatingNew) {
      await onChangeProducts([saved, ...products]);
    } else {
      const next = products.map((p) => (p.slug === saved.slug ? saved : p));
      await onChangeProducts(next);
    }
  };

  const handleDeleteProduct = async (slug: string) => {
    const next = products.filter((p) => p.slug !== slug);
    await onChangeProducts(next);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="border border-[var(--color-hairline)] bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            <div className="relative flex-1 sm:max-w-sm">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cerca prodotto o brand..."
                aria-label="Cerca prodotto o brand"
                className="field-input pl-9"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'Tutti' | OutletCategory)}
              aria-label="Filtra per categoria"
              className="field-input sm:w-52"
            >
              <option value="Tutti">Tutte le categorie</option>
              {OUTLET_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingSlug(null);
              setCreatingNew(true);
            }}
            className="btn-primary shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Nuovo prodotto</span>
          </button>
        </div>

        {/* Status Filter Bar */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--color-hairline)] pt-3">
          {(
            [
              ['all', `Tutti (${counts.all})`],
              ['available', `Disponibili (${counts.available})`],
              ['sold', `Venduti (${counts.sold})`],
              ['hidden', `Nascosti (${counts.hidden})`],
            ] as const
          ).map(([key, label]) => {
            const active = statusFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`cursor-pointer border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                    : 'border-[var(--color-stone-border)] bg-[var(--color-canvas)] text-[var(--color-ink-soft)] hover:border-[var(--color-primary)]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Product List */}
      {filtered.length === 0 ? (
        <div className="border border-[var(--color-hairline)] bg-white px-6 py-12 text-center">
          <p className="text-sm text-[var(--color-muted)]">
            Nessun prodotto trovato con i filtri attuali.
          </p>
        </div>
      ) : (
        <div className="border border-[var(--color-hairline)] bg-white">
          {/* Desktop Table Header */}
          <div className="hidden grid-cols-12 items-center gap-4 border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] px-5 py-3.5 md:grid">
            <div className="font-mono-label col-span-5 text-[11px] font-semibold text-[var(--color-primary)]/80">
              Prodotto
            </div>
            <div className="font-mono-label col-span-2 text-[11px] font-semibold text-[var(--color-primary)]/80">
              Prezzo Outlet
            </div>
            <div className="font-mono-label col-span-2 text-center text-[11px] font-semibold text-[var(--color-primary)]/80">
              Stato
            </div>
            <div className="font-mono-label col-span-1 text-center text-[11px] font-semibold text-[var(--color-primary)]/80">
              Home
            </div>
            <div className="font-mono-label col-span-2 text-center text-[11px] font-semibold text-[var(--color-primary)]/80">
              Azioni
            </div>
          </div>

          <ul className="divide-y divide-[var(--color-hairline)]">
            {filtered.map((item) => {
              const discount = getDiscountPercent(item.listPrice, item.outletPrice);
              const thumb = item.images[0] ? resolveImageUrl(item.images[0]) : '';

              return (
                <li
                  key={item.slug}
                  className="grid grid-cols-2 items-center gap-4 px-5 py-4 transition-colors hover:bg-[var(--color-canvas)]/60 md:grid-cols-12"
                >
                  {/* Thumbnail + Identity */}
                  <div className="col-span-2 flex items-center gap-4 md:col-span-5">
                    <div className="h-16 w-20 shrink-0 overflow-hidden border border-[var(--color-hairline)] bg-[var(--color-stone)]">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={item.title}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] text-[var(--color-muted)]">
                          No foto
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono-label truncate text-[10px] text-[var(--color-accent-warm)]">
                        {item.category} · {item.brand}
                      </p>
                      <p className="mt-0.5 truncate text-sm font-medium text-[var(--color-primary)]">
                        {item.title}
                      </p>
                      {item.dimensions && (
                        <p className="mt-0.5 truncate text-xs text-[var(--color-muted)]">
                          {item.dimensions}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Prices */}
                  <div className="md:col-span-2">
                    {item.outletPrice !== null ? (
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-semibold text-[var(--color-primary)]">
                            {formatEuro(item.outletPrice)}
                          </span>
                          {discount !== null && (
                            <span className="font-mono text-[11px] text-[var(--color-accent-warm)]">
                              -{discount}%
                            </span>
                          )}
                        </div>
                        {item.listPrice !== null && (
                          <p className="text-xs text-[var(--color-muted)] line-through">
                            {formatEuro(item.listPrice)}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-[var(--color-muted)]">
                        Trattativa in showroom
                      </span>
                    )}
                  </div>

                  {/* Quick Status Selector */}
                  <div className="col-span-1 flex justify-end md:col-span-2 md:justify-center">
                    <div className="relative flex h-9 w-full max-w-[155px] items-center justify-between gap-2 border border-[var(--color-stone-border)] bg-white px-3 transition-colors focus-within:border-[var(--color-primary)] hover:border-[var(--color-primary)]/60">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT[item.status]}`}
                        />
                        <span className="truncate text-xs font-medium text-[var(--color-primary)]">
                          {OUTLET_STATUS_LABELS[item.status]}
                        </span>
                      </div>
                      <ChevronDown
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-[var(--color-muted)]"
                      />
                      <select
                        value={item.status}
                        aria-label={`Stato di ${item.title}`}
                        onChange={(e) =>
                          handleQuickStatus(item.slug, e.target.value as OutletStatus)
                        }
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      >
                        {(Object.keys(OUTLET_STATUS_LABELS) as OutletStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {OUTLET_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Quick Featured Toggle */}
                  <div className="col-span-1 flex items-center gap-2 md:col-span-1 md:justify-center">
                    <button
                      type="button"
                      onClick={() => handleQuickFeatured(item.slug)}
                      aria-pressed={Boolean(item.featured)}
                      title={
                        item.featured
                          ? 'Rimuovi dalla homepage'
                          : 'Metti in evidenza in homepage'
                      }
                      className={`cursor-pointer border p-2 transition-colors ${
                        item.featured
                          ? 'border-[var(--color-accent-warm)] bg-[var(--color-accent-warm)]/10 text-[var(--color-accent-warm)]'
                          : 'border-[var(--color-stone-border)] bg-white text-[var(--color-muted)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
                      }`}
                    >
                      <Star
                        className="h-4 w-4"
                        fill={item.featured ? 'currentColor' : 'none'}
                      />
                    </button>
                    <span className="text-xs text-[var(--color-muted)] md:hidden">
                      In evidenza
                    </span>
                  </div>

                  {/* Edit Action */}
                  <div className="col-span-1 flex items-center justify-end md:col-span-2 md:justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        setCreatingNew(false);
                        setEditingSlug(item.slug);
                      }}
                      className="btn-outline min-h-[36px] px-3 py-1.5"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Modifica</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {(creatingNew || editingProduct) && (
        <OutletDrawer
          product={creatingNew ? null : editingProduct}
          isNew={creatingNew}
          existingSlugs={products.map((p) => p.slug)}
          onClose={() => {
            setCreatingNew(false);
            setEditingSlug(null);
          }}
          onSave={handleSaveProduct}
          onDelete={creatingNew ? undefined : handleDeleteProduct}
        />
      )}
    </div>
  );
}
