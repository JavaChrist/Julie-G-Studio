import React from 'react';
import Modal from './Modal';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title: string;
  isWorking: boolean;
  onConfirm: () => void;
  onClose: () => void;
  children: React.ReactNode;
}

const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  isOpen,
  title,
  isWorking,
  onConfirm,
  onClose,
  children,
}) => (
  <Modal isOpen={isOpen} onClose={() => !isWorking && onClose()} title={title}>
    <div className="mb-4 text-sm text-gray-700 dark:text-gray-200">{children}</div>
    <div className="flex gap-3">
      <button
        type="button"
        className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-900 rounded-lg"
        onClick={onClose}
        disabled={isWorking}
      >
        Annuler
      </button>
      <button
        type="button"
        className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg"
        onClick={onConfirm}
        disabled={isWorking}
      >
        {isWorking ? 'Suppression...' : 'Supprimer'}
      </button>
    </div>
  </Modal>
);

export default ConfirmDeleteModal;
