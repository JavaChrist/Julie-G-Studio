import { getApp } from 'firebase/app';
import { collection, getDocs, getFirestore } from 'firebase/firestore/lite';
import '../firebase/firebaseConfig';
import type { Portfolio } from '../types';
import { mergePortfolios, PORTFOLIOS_COLLECTION, type PortfolioDoc } from './portfolios';

const READ_TIMEOUT_MS = 4_000;

/**
 * Albums visibles sur le site, lus au rendu de la page (getServerSideProps)
 * pour qu'un changement fait dans l'admin soit en ligne immédiatement.
 * Un album sans photo reste masqué. Si Firestore ne répond pas, on affiche
 * les albums d'origine plutôt qu'une page en erreur.
 */
export const getPublicPortfolios = async (): Promise<Portfolio[]> => {
  let docs = new Map<string, PortfolioDoc>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const snapshot = await Promise.race([
      getDocs(collection(getFirestore(getApp()), PORTFOLIOS_COLLECTION)),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('délai dépassé')), READ_TIMEOUT_MS);
      }),
    ]);
    docs = new Map(snapshot.docs.map(d => [d.id, d.data() as PortfolioDoc]));
  } catch (error) {
    console.error('Lecture des portfolios impossible, albums d\'origine affichés:', error);
  } finally {
    clearTimeout(timer);
  }
  return mergePortfolios(docs).filter(p => p.photos.length > 0);
};
