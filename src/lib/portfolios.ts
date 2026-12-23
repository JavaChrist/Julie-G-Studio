import { defaultPortfolios } from '../data/defaultPortfolios';
import type { Portfolio } from '../types';

export const PORTFOLIOS_COLLECTION = 'portfolios';

/** Document Firestore : un album complet, ou la marque de suppression d'un album d'origine. */
export type PortfolioDoc = Partial<Omit<Portfolio, 'id'>> & { deleted?: boolean };

export const findDefaultPortfolio = (id: string): Portfolio | undefined =>
  defaultPortfolios.find(p => p.id === id);

/** Applique un document Firestore à l'album d'origine de même id, s'il existe. */
export const resolvePortfolio = (id: string, data: PortfolioDoc | undefined): Portfolio | null => {
  const base = findDefaultPortfolio(id);
  if (data?.deleted || (!data && !base)) return null;

  const photos = data?.photos ?? base?.photos ?? [];
  const cover = data?.cover ?? base?.cover ?? '';
  return {
    id,
    title: data?.title ?? base?.title ?? id,
    tagline: data?.tagline ?? base?.tagline ?? '',
    description: data?.description ?? base?.description ?? '',
    cover: photos.includes(cover) ? cover : photos[0] ?? '',
    photos,
    order: data?.order ?? base?.order ?? 0,
  };
};

/** Fusionne les albums d'origine avec ceux enregistrés dans Firestore. */
export const mergePortfolios = (docs: Map<string, PortfolioDoc>): Portfolio[] => {
  const ids = new Set([...defaultPortfolios.map(p => p.id), ...Array.from(docs.keys())]);
  return Array.from(ids)
    .map(id => resolvePortfolio(id, docs.get(id)))
    .filter((p): p is Portfolio => p !== null)
    .sort((a, b) => a.order - b.order);
};

/** « Bébé & Famille » → « bebe-famille » */
export const slugify = (title: string): string =>
  title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
