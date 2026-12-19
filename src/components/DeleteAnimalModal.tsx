import React from 'react';
import { Trash2, X } from 'lucide-react';
import { AdoptedAnimal } from '../types';
import { WildlifePhoto } from './WildlifePhoto';

interface DeleteAnimalModalProps {
  animal: AdoptedAnimal | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirmDelete: () => Promise<void>;
}

// Confirmation modal before deleting a buddy and its logged history
export const DeleteAnimalModal: React.FC<DeleteAnimalModalProps> = ({
  animal,
  deleting,
  onCancel,
  onConfirmDelete,
}) => {
  if (!animal) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#020617]/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-animal-title"
    >
      <div className="bg-[#FFFFFF] border-2 border-[#FECDD3] rounded-3xl max-w-md w-full overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 bg-[#FFF1F2] border-b-2 border-[#FFE4E6]">
          <h2 id="delete-animal-title" className="fontDisplay text-xl font-bold text-[#881337]">
            Delete {animal.customName}?
          </h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            aria-label="Close delete dialog"
            className="p-1.5 text-[#BE123C] hover:bg-[#FFFFFF] rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-center gap-3.5">
            <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 bg-[#F0F9FF] border-2 border-[#E0F2FE]">
              <WildlifePhoto
                src={animal.photoUrl}
                category={animal.animalType}
                alt={animal.customName}
              />
            </div>
            <div className="min-w-0">
              <p className="fontDisplay text-lg font-bold text-[#0F172A] truncate">
                {animal.customName}
              </p>
              <p className="text-xs font-semibold text-[#475569] truncate">
                {animal.commonName} · Tag {animal.tagCode}
              </p>
            </div>
          </div>

          <p className="text-sm text-[#475569] leading-relaxed">
            Deleting <strong>{animal.customName}</strong> will permanently remove this animal from
            your club, along with their adventure map stops, storybook tales, and badges. You can
            always adopt them again later from the Explore page.
          </p>

          <div className="flex items-center justify-end gap-3 pt-2 border-t-2 border-[#F1F5F9]">
            <button
              type="button"
              onClick={onCancel}
              disabled={deleting}
              className="px-4 py-2.5 text-xs font-bold text-[#334155] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-xl transition-colors"
            >
              Keep Buddy
            </button>
            <button
              type="button"
              onClick={() => void onConfirmDelete()}
              disabled={deleting}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold text-[#FFFFFF] bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-60 rounded-xl shadow-[0_3px_0_0_#BE123C] active:translate-y-0.5 transition-all whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{deleting ? 'Deleting…' : 'Yes, Delete Animal'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};