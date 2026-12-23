import React, { useState } from 'react';
import type { PortfolioTexts } from '../../types';

interface PortfolioTextsFormProps {
  initial?: PortfolioTexts;
  submitLabel: string;
  isSubmitting: boolean;
  onSubmit: (texts: PortfolioTexts) => void;
  onCancel?: () => void;
}

const fieldClasses =
  'w-full px-3 py-2 bg-white text-charcoal border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500';

const PortfolioTextsForm: React.FC<PortfolioTextsFormProps> = ({
  initial,
  submitLabel,
  isSubmitting,
  onSubmit,
  onCancel,
}) => {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [tagline, setTagline] = useState(initial?.tagline ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({ title: title.trim(), tagline: tagline.trim(), description: description.trim() });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block text-sm font-medium text-charcoal">
        Titre *
        <input
          className={`${fieldClasses} mt-1`}
          value={title}
          onChange={e => setTitle(e.target.value)}
          maxLength={60}
          placeholder="Ex : Baptême"
          required
        />
      </label>
      <label className="block text-sm font-medium text-charcoal">
        Phrase courte (affichée sur l'accueil)
        <input
          className={`${fieldClasses} mt-1`}
          value={tagline}
          onChange={e => setTagline(e.target.value)}
          maxLength={80}
          placeholder="Ex : Un premier pas dans la lumière"
        />
      </label>
      <label className="block text-sm font-medium text-charcoal">
        Description (affichée en haut de l'album)
        <textarea
          className={`${fieldClasses} mt-1`}
          value={description}
          onChange={e => setDescription(e.target.value)}
          rows={4}
          maxLength={1000}
        />
      </label>
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={isSubmitting || !title.trim()}
          className="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
        >
          {isSubmitting ? 'Enregistrement...' : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-900 rounded-lg transition-colors"
          >
            Annuler
          </button>
        )}
      </div>
    </form>
  );
};

export default PortfolioTextsForm;
