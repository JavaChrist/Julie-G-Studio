import React from 'react';
import type { GetServerSideProps } from 'next';
import { useRouter } from 'next/router';
import { ArrowLeft } from 'lucide-react';
import Gallery from '../../components/ui/Gallery';
import { getPublicPortfolios } from '../../lib/portfolioServer';
import type { Portfolio } from '../../types';

interface PortfolioCategoryProps {
  portfolio: Portfolio | null;
}

export const getServerSideProps: GetServerSideProps<PortfolioCategoryProps> = async ({ params, res }) => {
  const portfolios = await getPublicPortfolios();
  const portfolio = portfolios.find(p => p.id === params?.categorie) ?? null;
  if (!portfolio) res.statusCode = 404;
  return { props: { portfolio } };
};

const PortfolioCategory: React.FC<PortfolioCategoryProps> = ({ portfolio }) => {
  const router = useRouter();

  const handleBackClick = () => {
    router.push('/portfolios');
  };

  // Catégorie inconnue
  if (!portfolio) {
    return (
      <div className="min-h-screen bg-white transition-colors duration-300 py-16 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-8">
            Portfolio non trouvé
          </h1>
          <p className="text-gray-600 mb-8">
            Cet album n'existe pas ou n'est plus en ligne.
          </p>
          <button
            onClick={handleBackClick}
            className="inline-flex items-center px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors duration-300 font-medium"
          >
            <ArrowLeft className="mr-2 w-4 h-4" />
            Retour aux portfolios
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white transition-colors duration-300 py-16 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header avec bouton retour */}
        <div className="mb-12">
          <button
            onClick={handleBackClick}
            className="inline-flex items-center px-4 py-2 text-gray-600 hover:text-gray-900 transition-colors duration-300 mb-6 group"
          >
            <ArrowLeft className="mr-2 w-4 h-4 group-hover:-translate-x-1 transition-transform duration-300" />
            Retour aux portfolios
          </button>

          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            {portfolio.title}
          </h1>
          <p className="text-lg text-gray-700 max-w-4xl">
            {portfolio.description}
          </p>
        </div>

        {/* Galerie */}
        <Gallery images={portfolio.photos} />

        {/* Call to action */}
        <div className="text-center mt-16 py-8 border-t border-gray-200">
          <h3 className="text-2xl font-bold text-gray-900 mb-4">
            Vous aimez ce style ?
          </h3>
          <p className="text-gray-700 mb-6 max-w-3xl mx-auto">
            Contactez-moi pour discuter de votre projet et créer ensemble des souvenirs uniques
          </p>
          <button
            onClick={() => router.push('/')}
            className="inline-flex items-center px-8 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors duration-300 font-medium"
          >
            Retour à l'accueil
          </button>
        </div>
      </div>
    </div>
  );
};

export default PortfolioCategory;
