import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeft, ExternalLink, Star, Trash2, Upload } from 'lucide-react';
import ConfirmDeleteModal from '../../../components/ui/ConfirmDeleteModal';
import PortfolioTextsForm from '../../../components/ui/PortfolioTextsForm';
import { useRequireAdmin } from '../../../hooks/useRequireAdmin';
import { captureLocalFiles, partitionImageFiles, uploadImages } from '../../../services/albumCreationService';
import {
  addPortfolioPhotos,
  deletePortfolioFiles,
  describePortfolioError,
  getPortfolio,
  portfolioStorageFolder,
  removePortfolioPhotos,
  setPortfolioCover,
  updatePortfolioTexts,
} from '../../../services/portfolioService';
import type { Portfolio, PortfolioTexts } from '../../../types';

const AdminEditPortfolioPage: React.FC = () => {
  const router = useRouter();
  const isAdmin = useRequireAdmin();
  const id = typeof router.query.id === 'string' ? router.query.id : '';

  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isWorking, setIsWorking] = useState(false);
  const [progress, setProgress] = useState<{ label: string; percent: number } | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [skipped, setSkipped] = useState<string[]>([]);

  useEffect(() => {
    if (!isAdmin || !id) return;
    let isCancelled = false;
    getPortfolio(id)
      .then(data => !isCancelled && setPortfolio(data))
      .catch(err => !isCancelled && setError(`Chargement impossible. ${describePortfolioError(err)}`))
      .finally(() => !isCancelled && setIsLoading(false));
    return () => {
      isCancelled = true;
    };
  }, [isAdmin, id]);

  /** Lance une modification et affiche l'album tel qu'il est enregistré. */
  const save = async (action: () => Promise<Portfolio>, successMessage: string) => {
    setIsWorking(true);
    setError(null);
    setMessage(null);
    try {
      setPortfolio(await action());
      setMessage(successMessage);
    } catch (err) {
      setError(`Enregistrement impossible. ${describePortfolioError(err)}`);
    } finally {
      setIsWorking(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const { valid, invalid } = partitionImageFiles(Array.from(input.files || []));
    if (valid.length + invalid.length === 0) return;

    // Copie immédiate, avant tout await : voir captureLocalFiles.
    const capture = captureLocalFiles(valid);
    setProgress({ label: 'Préparation des photos…', percent: 0 });
    setSkipped([]);

    await save(async () => {
      const { ready, failed } = await capture;
      const { successes, failures } = await uploadImages(ready, portfolioStorageFolder(id), {
        onProgress: (current, total, percent) =>
          setProgress({ label: `Envoi de la photo ${current} sur ${total}`, percent }),
      });
      setSkipped([
        ...invalid.map(({ file, reason }) => `${file.name} : ${reason}`),
        ...[...failed, ...failures].map(f => `${f.fileName} : ${f.reason}`),
      ]);
      if (successes.length === 0) throw new Error("Aucune photo n'a pu être envoyée.");

      const urls = successes.map(s => s.url);
      try {
        return await addPortfolioPhotos(id, urls);
      } catch (err) {
        await deletePortfolioFiles(id, urls); // Ne pas laisser de fichiers orphelins
        throw err;
      }
    }, 'Photos ajoutées.');

    setProgress(null);
    input.value = '';
  };

  const handleDeleteSelected = async () => {
    await save(() => removePortfolioPhotos(id, Array.from(selected)), 'Photos supprimées.');
    setSelected(new Set());
    setIsConfirmingDelete(false);
  };

  const toggleSelect = (url: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (!next.delete(url)) next.add(url);
      return next;
    });
  };

  const backLink = (
    <Link href="/admin/portfolios" className="inline-flex items-center mb-6 text-gray-700 hover:text-gray-900">
      <ArrowLeft className="w-4 h-4 mr-2" /> Retour à Mes univers
    </Link>
  );

  if (!portfolio) {
    return (
      <div className="min-h-screen bg-cream-main py-8 px-4">
        <div className="max-w-5xl mx-auto">
          {backLink}
          <p className="text-gray-700">{error ?? (isLoading ? 'Chargement...' : "Cet album n'existe pas.")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-main py-8 px-4">
      <div className="max-w-5xl mx-auto">
        {backLink}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{portfolio.title}</h1>
            {portfolio.photos.length > 0 ? (
              <a
                href={`/portfolios/${id}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center text-sm text-primary-700 hover:underline"
              >
                Voir l'album en ligne <ExternalLink className="w-3 h-3 ml-1" />
              </a>
            ) : (
              <p className="text-sm text-gray-700">Masqué du site tant qu'il n'a pas de photo</p>
            )}
          </div>
          <label
            className={`inline-flex items-center px-4 py-2 rounded-lg text-white ${
              isWorking ? 'bg-primary-400 cursor-not-allowed' : 'bg-primary-600 hover:bg-primary-700 cursor-pointer'
            }`}
          >
            <Upload className="w-4 h-4 mr-2" /> Ajouter des photos
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={handleUpload}
              disabled={isWorking}
            />
          </label>
        </div>

        {error && (
          <div role="alert" className="mb-4 bg-red-500/10 border border-red-500/30 text-red-700 rounded-lg p-3">
            {error}
          </div>
        )}

        {message && (
          <div role="status" className="mb-4 bg-green-500/10 border border-green-500/30 text-green-800 rounded-lg p-3">
            {message}
          </div>
        )}

        {progress && (
          <div className="mb-4 bg-primary-500/10 border border-primary-500/30 rounded-lg p-3">
            <div className="flex justify-between text-sm text-charcoal mb-2">
              <span>{progress.label}</span>
              <span>{progress.percent}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-primary-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>
        )}

        {skipped.length > 0 && (
          <div className="mb-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
            <p className="text-sm font-medium text-yellow-700 mb-1">Photos ignorées ({skipped.length})</p>
            <ul className="text-xs text-charcoal space-y-1 list-disc list-inside">
              {skipped.map(reason => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <p className="text-sm text-gray-700">
            {portfolio.photos.length} photo{portfolio.photos.length > 1 ? 's' : ''}. Cochez celles à supprimer,
            l'étoile choisit la couverture.
          </p>
          <button
            type="button"
            onClick={() => setIsConfirmingDelete(true)}
            disabled={selected.size === 0 || isWorking}
            className="inline-flex items-center px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:bg-gray-300 disabled:text-gray-600 text-white"
          >
            <Trash2 className="w-4 h-4 mr-2" /> Supprimer la sélection ({selected.size})
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {portfolio.photos.map((url, index) => {
            const isCover = url === portfolio.cover;
            return (
              <div
                key={url}
                className={`relative aspect-square rounded-lg overflow-hidden border-2 bg-cream-light ${
                  selected.has(url) ? 'border-red-500' : 'border-gray-200'
                }`}
              >
                <label className="absolute inset-0 cursor-pointer">
                  <Image
                    src={url}
                    alt={`Photo ${index + 1}`}
                    fill
                    className="object-contain"
                    sizes="(max-width: 768px) 50vw, 25vw"
                  />
                  <input
                    type="checkbox"
                    className="absolute top-2 right-2 w-5 h-5 accent-red-600"
                    checked={selected.has(url)}
                    onChange={() => toggleSelect(url)}
                    disabled={isWorking}
                    aria-label={`Sélectionner la photo ${index + 1}`}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => save(() => setPortfolioCover(id, url), 'Couverture modifiée.')}
                  disabled={isCover || isWorking}
                  title={isCover ? 'Couverture actuelle' : 'Définir comme couverture'}
                  aria-label={isCover ? 'Couverture actuelle' : `Définir la photo ${index + 1} comme couverture`}
                  className={`absolute bottom-2 left-2 p-2 rounded-full ${
                    isCover ? 'bg-primary-600 text-white' : 'bg-white/90 text-gray-700 hover:bg-white'
                  }`}
                >
                  <Star className="w-4 h-4" fill={isCover ? 'currentColor' : 'none'} />
                </button>
              </div>
            );
          })}
        </div>

        <div className="bg-cream-light rounded-xl p-6 border border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Textes de l'album</h2>
          <PortfolioTextsForm
            initial={portfolio}
            submitLabel="Enregistrer les textes"
            isSubmitting={isWorking}
            onSubmit={(texts: PortfolioTexts) => save(() => updatePortfolioTexts(id, texts), 'Textes enregistrés.')}
          />
        </div>
      </div>

      <ConfirmDeleteModal
        isOpen={isConfirmingDelete}
        title="Supprimer des photos"
        isWorking={isWorking}
        onConfirm={handleDeleteSelected}
        onClose={() => setIsConfirmingDelete(false)}
      >
        {selected.size} photo(s) seront retirées de l'album <strong>{portfolio.title}</strong>. Cette action est
        définitive.
      </ConfirmDeleteModal>
    </div>
  );
};

export default AdminEditPortfolioPage;
