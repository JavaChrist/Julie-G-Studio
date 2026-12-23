import React from 'react';
import type { GetServerSideProps } from 'next';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/router';
import PortfolioCard from '../components/ui/PortfolioCard';
import { getPublicPortfolios } from '../lib/portfolioServer';
import type { Portfolio } from '../types';

interface PortfoliosProps {
  portfolios: Portfolio[];
}

export const getServerSideProps: GetServerSideProps<PortfoliosProps> = async () => ({
  props: { portfolios: await getPublicPortfolios() },
});

const Portfolios: React.FC<PortfoliosProps> = ({ portfolios }) => {
  const router = useRouter();

  const handleBackClick = () => {
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-white transition-colors duration-300 py-16 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Bouton retour */}
        <div className="mb-8">
          <button
            onClick={handleBackClick}
            className="inline-flex items-center px-4 py-2 text-gray-600 hover:text-gray-900 transition-colors duration-300 group"
          >
            <ArrowLeft className="mr-2 w-4 h-4 group-hover:-translate-x-1 transition-transform duration-300" />
            Retour à l'accueil
          </button>
        </div>

        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Mes univers
          </h1>
          <p className="text-lg md:text-xl text-gray-700 max-w-4xl mx-auto">
            Parce que les plus beaux souvenirs sont ceux que l’on ressent encore en les regardant. <br />
            Derrière chaque regard, une histoire. Derrière chaque photo, une émotion. <br />
            Avec délicatesse et sincérité, je capture ce qui compte : vos liens, vos instants vrais, votre amour.
          </p>
        </div>

        {/* Grille des portfolios */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 md:gap-8">
          {portfolios.map(category => (
            <PortfolioCard
              key={category.id}
              title={category.title}
              image={category.cover}
              link={`/portfolios/${category.id}`}
            />
          ))}
        </div>

        {/* Call to action */}
        <div className="text-center mt-16">
          <p className="text-gray-600 mb-6">
            Chaque univers raconte une histoire unique
          </p>
          <button
            onClick={handleBackClick}
            className="inline-flex items-center px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors duration-300 font-medium"
          >
            <svg className="mr-2 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Retour à l'accueil
          </button>
        </div>
      </div>
    </div>
  );
};

export default Portfolios; 