import React, { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeft, ExternalLink, ImageOff, Pencil, Plus, Trash2 } from 'lucide-react';
import ConfirmDeleteModal from '../../../components/ui/ConfirmDeleteModal';
import PortfolioTextsForm from '../../../components/ui/PortfolioTextsForm';
import { useRequireAdmin } from '../../../hooks/useRequireAdmin';
import {
  createPortfolio,
  deletePortfolio,
  describePortfolioError,
  listPortfolios,
} from '../../../services/portfolioService';
import type { Portfolio, PortfolioTexts } from '../../../types';

const AdminPortfoliosPage: React.FC = () => {
  const router = useRouter();
  const isAdmin = useRequireAdmin();
  const [portfolios, setPortfolios] = useState<Portfolio[] | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Portfolio | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setPortfolios(await listPortfolios());
    } catch (err) {
      setError(`Chargement impossible. ${describePortfolioError(err)}`);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  const handleCreate = async (texts: PortfolioTexts) => {
    setIsWorking(true);
    setError(null);
    try {
      const id = await createPortfolio(texts);
      await router.push(`/admin/portfolios/${id}`);
    } catch (err) {
      setError(`Création impossible. ${describePortfolioError(err)}`);
      setIsWorking(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsWorking(true);
    setError(null);
    try {
      await deletePortfolio(deleteTarget);
      await load();
    } catch (err) {
      setError(`Suppression impossible. ${describePortfolioError(err)}`);
    } finally {
      setIsWorking(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="min-h-screen bg-cream-main py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <Link href="/admin" className="inline-flex items-center mb-6 text-gray-700 hover:text-gray-900">
          <ArrowLeft className="w-4 h-4 mr-2" /> Retour au dashboard
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-1">Mes univers</h1>
            <p className="text-gray-700">Albums publics affichés sur l'accueil et la page Portfolios</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href="/portfolios"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-900 rounded-lg transition-colors"
            >
              <ExternalLink className="w-4 h-4 mr-2" /> Voir la page
            </a>
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              disabled={!portfolios || isCreating}
              className="inline-flex items-center px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
            >
              <Plus className="w-5 h-5 mr-2" /> Nouvel album
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="mb-6 bg-red-500/10 border border-red-500/30 text-red-700 rounded-lg p-3">
            {error}
          </div>
        )}

        {isCreating && (
          <div className="mb-8 bg-cream-light rounded-xl p-6 border border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Nouvel album</h2>
            <PortfolioTextsForm
              submitLabel="Créer et ajouter des photos"
              isSubmitting={isWorking}
              onSubmit={handleCreate}
              onCancel={() => setIsCreating(false)}
            />
          </div>
        )}

        {!portfolios && !error && <p className="text-gray-700">Chargement...</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {portfolios?.map(portfolio => (
            <div
              key={portfolio.id}
              className="bg-cream-light rounded-xl overflow-hidden border border-gray-200 flex flex-col"
            >
              <div className="relative aspect-[2/3] bg-gray-200">
                {portfolio.cover ? (
                  <Image
                    src={portfolio.cover}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <ImageOff className="w-8 h-8 text-gray-500" />
                  </div>
                )}
              </div>
              <div className="p-4 flex flex-col flex-1">
                <h2 className="font-semibold text-gray-900">{portfolio.title}</h2>
                <p className="text-sm text-gray-600 mb-4">
                  {portfolio.photos.length === 0
                    ? "Aucune photo, masqué du site"
                    : `${portfolio.photos.length} photo${portfolio.photos.length > 1 ? 's' : ''}`}
                </p>
                <div className="mt-auto flex gap-2">
                  <Link
                    href={`/admin/portfolios/${portfolio.id}`}
                    className="flex-1 inline-flex items-center justify-center px-3 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm rounded-lg transition-colors"
                  >
                    <Pencil className="w-4 h-4 mr-2" /> Modifier
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(portfolio)}
                    aria-label={`Supprimer l'album ${portfolio.title}`}
                    className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDeleteModal
        isOpen={!!deleteTarget}
        title="Supprimer l'album"
        isWorking={isWorking}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      >
        L'album <strong>{deleteTarget?.title}</strong> et ses {deleteTarget?.photos.length} photo(s) seront
        retirés du site. Cette action est définitive.
      </ConfirmDeleteModal>
    </div>
  );
};

export default AdminPortfoliosPage;
