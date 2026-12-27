export type OutletCategory =
  | 'Cucine'
  | 'Zona Giorno'
  | 'Divani & Poltrone'
  | 'Zona Notte'
  | 'Camerette';

export type OutletStatus = 'available' | 'sold' | 'hidden';

export interface OutletProduct {
  slug: string;
  title: string;
  brand: string;
  category: OutletCategory;
  listPrice: number | null;
  outletPrice: number | null;
  summary: string;
  dimensions: string;
  specs: string[];
  images: string[];
  featured?: boolean;
  status: OutletStatus;
}

export interface HeroSlide {
  id: string;
  title: string;
  subtitle: string;
  verticalCaption: string;
  ctaLabel: string;
  ctaHref: string;
  image: string;
  imageAlt: string;
}

export interface SiteAnnouncement {
  enabled: boolean;
  text: string;
  linkLabel?: string;
  linkHref?: string;
}

export interface EditableSiteInfo {
  phoneDisplay: string;
  phoneHref: string;
  email: string;
  emailHref: string;
  hoursNote: string;
  parkingNote: string;
  announcement: SiteAnnouncement;
}

export interface SiteContentPayload {
  updatedAt: string;
  outlet: OutletProduct[];
  heroSlides: HeroSlide[];
  siteInfo: EditableSiteInfo;
}

export const OUTLET_CATEGORIES: OutletCategory[] = [
  'Cucine',
  'Zona Giorno',
  'Divani & Poltrone',
  'Zona Notte',
  'Camerette',
];

export const OUTLET_STATUS_LABELS: Record<OutletStatus, string> = {
  available: 'Disponibile',
  sold: 'Venduto',
  hidden: 'Nascosto',
};

export function formatEuro(value: number): string {
  const isWhole = Math.abs(value - Math.round(value)) < 0.001;
  const [intPart, decPart] = value.toFixed(isWhole ? 0 : 2).split('.');
  const groupedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return decPart ? `${groupedInt},${decPart} €` : `${groupedInt} €`;
}

export function getDiscountPercent(
  listPrice: number | null,
  outletPrice: number | null,
): number | null {
  if (!listPrice || !outletPrice || listPrice <= outletPrice) return null;
  return Math.round(((listPrice - outletPrice) / listPrice) * 100);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
