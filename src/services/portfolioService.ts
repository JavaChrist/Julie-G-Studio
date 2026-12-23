import { collection, deleteDoc, doc, getDoc, getDocs, runTransaction, setDoc } from 'firebase/firestore';
import { deleteObject, ref } from 'firebase/storage';
import { db, storage } from '../firebase/firebaseConfig';
import {
  findDefaultPortfolio,
  mergePortfolios,
  PORTFOLIOS_COLLECTION,
  resolvePortfolio,
  slugify,
  type PortfolioDoc,
} from '../lib/portfolios';
import type { Portfolio, PortfolioTexts } from '../types';
import { extractStoragePath } from './adminService';

// Les fonctions d'écriture lèvent une erreur en cas d'échec : à l'appelant de l'afficher.

const portfolioRef = (id: string) => doc(db, PORTFOLIOS_COLLECTION, id);

/** Dossier Storage, sous albums/ pour rester couvert par les règles existantes. */
export const portfolioStorageFolder = (id: string): string => `portfolio-${id}`;

/** Message lisible pour une erreur Firebase. */
export const describePortfolioError = (error: unknown): string => {
  const code = (error as { code?: string })?.code ?? '';
  if (code.endsWith('permission-denied') || code === 'storage/unauthorized') {
    return "Firebase refuse l'écriture : vérifiez les règles de sécurité (voir FIREBASE_RULES.md).";
  }
  return error instanceof Error ? error.message : 'Erreur inconnue';
};

/** Tous les albums, y compris ceux sans photo (masqués du site). */
export const listPortfolios = async (): Promise<Portfolio[]> => {
  const snapshot = await getDocs(collection(db, PORTFOLIOS_COLLECTION));
  return mergePortfolios(new Map(snapshot.docs.map(d => [d.id, d.data() as PortfolioDoc])));
};

export const getPortfolio = async (id: string): Promise<Portfolio | null> => {
  const snapshot = await getDoc(portfolioRef(id));
  return resolvePortfolio(id, snapshot.data() as PortfolioDoc | undefined);
};

/** Crée un album vide et renvoie son id, dérivé du titre. */
export const createPortfolio = async (texts: PortfolioTexts): Promise<string> => {
  const base = slugify(texts.title) || 'album';

  // Un album d'origine supprimé garde un document : son id n'est pas réutilisé.
  let id = base;
  for (let n = 2; findDefaultPortfolio(id) || (await getDoc(portfolioRef(id))).exists(); n++) {
    id = `${base}-${n}`;
  }

  await setDoc(portfolioRef(id), {
    ...texts,
    cover: '',
    photos: [],
    order: Date.now(), // Après les albums existants
    updatedAt: new Date().toISOString(),
  });
  return id;
};

/** Modifie l'album à partir de sa version enregistrée, et renvoie le résultat. */
const updatePortfolio = (
  id: string,
  change: (current: Portfolio) => Partial<Omit<Portfolio, 'id' | 'order'>>
): Promise<Portfolio> =>
  runTransaction(db, async transaction => {
    const snapshot = await transaction.get(portfolioRef(id));
    const current = resolvePortfolio(id, snapshot.data() as PortfolioDoc | undefined);
    if (!current) throw new Error("Cet album n'existe plus.");

    const data = { ...current, ...change(current), updatedAt: new Date().toISOString() };
    const updated = resolvePortfolio(id, data) as Portfolio;
    const { id: _id, ...fields } = data;
    transaction.set(portfolioRef(id), { ...fields, cover: updated.cover });
    return updated;
  });

export const updatePortfolioTexts = (id: string, texts: PortfolioTexts) =>
  updatePortfolio(id, () => texts);

export const setPortfolioCover = (id: string, cover: string) => updatePortfolio(id, () => ({ cover }));

export const addPortfolioPhotos = (id: string, urls: string[]) =>
  updatePortfolio(id, current => ({ photos: [...current.photos, ...urls] }));

export const removePortfolioPhotos = async (id: string, urls: string[]): Promise<Portfolio> => {
  const removed = new Set(urls);
  const updated = await updatePortfolio(id, current => ({
    photos: current.photos.filter(url => !removed.has(url)),
  }));
  await deletePortfolioFiles(id, urls);
  return updated;
};

export const deletePortfolio = async (portfolio: Portfolio): Promise<void> => {
  if (findDefaultPortfolio(portfolio.id)) {
    await setDoc(portfolioRef(portfolio.id), { deleted: true, updatedAt: new Date().toISOString() });
  } else {
    await deleteDoc(portfolioRef(portfolio.id));
  }
  await deletePortfolioFiles(portfolio.id, portfolio.photos);
};

/**
 * Efface du Storage les fichiers de cet album. Les photos d'origine (/public)
 * sont ignorées. Un échec laisse un fichier inutilisé, sans effet sur le site.
 */
export const deletePortfolioFiles = async (id: string, urls: string[]): Promise<void> => {
  const folder = `albums/${portfolioStorageFolder(id)}/`;
  const paths = urls.map(extractStoragePath).filter((path): path is string => !!path?.startsWith(folder));
  const results = await Promise.allSettled(paths.map(path => deleteObject(ref(storage, path))));
  results.forEach((result, i) => {
    if (result.status === 'rejected') console.warn('Fichier non supprimé du Storage:', paths[i], result.reason);
  });
};
