import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { User } from 'firebase/auth';
import { BLUEPRINT_LIMITS, WildlifeCandidate } from '../types';
import { formatCoordinates } from '../utils/wildlifeHelpers';
import { WildlifePhoto } from './WildlifePhoto';

interface AdoptModalProps {
  candidate: WildlifeCandidate | null;
  user: User | null;
  submitting: boolean;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onConfirmAdopt: (payload: {
    customName: string;
    tagCode: string;
    notes: string;
  }) => Promise<void>;
}

const NAME_SUGGESTIONS: Record<string, string[]> = {
  Birds: ['Pip', 'Sunny', 'Feather', 'Skye', 'Breeze'],
  Mammals: ['Clover', 'Maple', 'Bramble', 'Acorn', 'Scout'],
  Marine: ['Splash', 'Nori', 'Bubbles', 'Pebble', 'Wave'],
  Reptiles: ['Ziggy', 'Sunny', 'Mossy', 'Baja', 'Sprout'],
  Amphibians: ['Puddle', 'Hopper', 'Lily', 'Dewdrop', 'Brook'],
  Insects: ['Flutter', 'Honey', 'Zippy', 'Dandelion', 'Spark'],
  Other: ['Cedar', 'Starlight', 'Linden', 'Fable', 'Meadow'],
};

// Modal for naming an adopted wild buddy and assigning a TrackTales tag code
export const AdoptModal: React.FC<AdoptModalProps> = ({
  candidate,
  user,
  submitting,
  onClose,
  onSignIn,
  onConfirmAdopt,
}) => {
  const [customName, setCustomName] = useState('');
  const [tagCode, setTagCode] = useState('');
  const [notes, setNotes] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!candidate) return;
    const suggestions = NAME_SUGGESTIONS[candidate.animalType] || NAME_SUGGESTIONS.Other;
    const defaultName = suggestions[Math.floor(Math.random() * suggestions.length)];
    const categoryPrefix = candidate.animalType.slice(0, 2).toUpperCase();
    const randomNumber = Math.floor(1000 + Math.random() * 8999);
    setCustomName(defaultName);
    setTagCode(`TT-${categoryPrefix}-${randomNumber}`);
    setNotes('');
    setValidationError(null);
  }, [candidate]);

  if (!candidate) return null;

  const suggestions = NAME_SUGGESTIONS[candidate.animalType] || NAME_SUGGESTIONS.Other;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = customName.trim();
    const cleanedTag = tagCode.trim().toUpperCase();

    if (!trimmedName) {
      setValidationError('Please pick a fun name for your new animal buddy.');
      return;
    }
    if (!BLUEPRINT_LIMITS.TAG_PATTERN.test(cleanedTag) || cleanedTag.length < 2) {
      setValidationError(
        'Tag code should use uppercase letters, numbers, or dashes (like TT-BI-4821).'
      );
      return;
    }
    setValidationError(null);
    await onConfirmAdopt({
      customName: trimmedName.slice(0, BLUEPRINT_LIMITS.CUSTOM_NAME_MAX),
      tagCode: cleanedTag.slice(0, BLUEPRINT_LIMITS.TAG_CODE_MAX),
      notes: notes.trim().slice(0, BLUEPRINT_LIMITS.NOTES_MAX),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#020617]/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="adopt-modal-title"
    >
      <div className="bg-[#FFFFFF] border-2 border-[#BAE6FD] rounded-3xl max-w-xl w-full overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 bg-[#F0F9FF] border-b-2 border-[#E0F2FE]">
          <h2 id="adopt-modal-title" className="fontDisplay text-xl font-bold text-[#0F172A]">
            Adopt & Name Your Animal Buddy
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#64748B] hover:text-[#0F172A] rounded-xl hover:bg-[#FFFFFF] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          <div className="flex gap-4 items-center pb-5 border-b-2 border-[#F0F9FF]">
            <div className="w-24 h-20 rounded-2xl overflow-hidden shrink-0 bg-[#F0F9FF] border-2 border-[#E0F2FE]">
              <WildlifePhoto
                src={candidate.photoUrl}
                category={candidate.animalType}
                alt={candidate.commonName}
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0369A1]">
                {candidate.animalType} · {candidate.conservationStatus}
              </p>
              <h3 className="fontDisplay text-xl font-bold text-[#0F172A] truncate">
                {candidate.commonName}
              </h3>
              <p className="text-xs italic text-[#64748B] truncate">{candidate.scientificName}</p>
              <p className="mt-1 fontMonoTabular text-[11px] text-[#64748B] truncate">
                {candidate.locationName} ·{' '}
                {formatCoordinates(candidate.latitude, candidate.longitude)}
              </p>
            </div>
          </div>

          {!user ? (
            <div className="py-4 space-y-4">
              <p className="text-sm text-[#334155] leading-relaxed">
                Sign in with Google to adopt <strong>{candidate.commonName}</strong>, save them to
                your club, ping their trips, and unlock fun AI storybooks!
              </p>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-bold text-[#475569] hover:bg-[#F1F5F9] rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  className="px-5 py-2.5 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] rounded-xl meadowButtonShadow transition-all"
                >
                  Sign in with Google to Adopt
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="custom-animal-name"
                  className="block text-xs font-bold text-[#334155] mb-1.5"
                >
                  What do you want to name your buddy?
                </label>
                <input
                  id="custom-animal-name"
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.CUSTOM_NAME_MAX}
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Type a fun name"
                  className="w-full px-3.5 py-2.5 text-sm font-bold text-[#0F172A] bg-[#F0F9FF]/70 border-2 border-[#E0F2FE] rounded-xl focus:outline-none focus:bg-[#FFFFFF] focus:border-[#10B981]"
                />
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-[#475569]">
                  <span className="font-bold">Fun ideas:</span>
                  {suggestions.map((suggestedName) => (
                    <button
                      key={suggestedName}
                      type="button"
                      onClick={() => setCustomName(suggestedName)}
                      className="px-2.5 py-1 rounded-lg bg-[#FFFBEB] hover:bg-[#FEF3C7] border border-[#FDE68A] text-[#451A03] font-bold transition-colors"
                    >
                      {suggestedName}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="tag-code-input"
                  className="block text-xs font-bold text-[#334155] mb-1.5"
                >
                  Explorer Tag Number
                </label>
                <input
                  id="tag-code-input"
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.TAG_CODE_MAX}
                  value={tagCode}
                  onChange={(e) => setTagCode(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 fontMonoTabular text-sm font-semibold text-[#0F172A] bg-[#F0F9FF]/70 border-2 border-[#E0F2FE] rounded-xl focus:outline-none focus:bg-[#FFFFFF] focus:border-[#10B981]"
                />
              </div>

              <div>
                <label
                  htmlFor="adopt-notes-input"
                  className="block text-xs font-bold text-[#334155] mb-1.5"
                >
                  Welcome Note (optional)
                </label>
                <textarea
                  id="adopt-notes-input"
                  rows={3}
                  maxLength={BLUEPRINT_LIMITS.NOTES_MAX}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Write why you picked this animal or what you hope they discover…"
                  className="w-full px-3.5 py-2.5 text-sm text-[#0F172A] bg-[#F0F9FF]/70 border-2 border-[#E0F2FE] rounded-xl focus:outline-none focus:bg-[#FFFFFF] focus:border-[#10B981] resize-none"
                />
              </div>

              {validationError && (
                <p className="text-xs font-bold text-[#BE123C]">{validationError}</p>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t-2 border-[#F0F9FF]">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-bold text-[#475569] hover:bg-[#F1F5F9] rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 rounded-xl meadowButtonShadow active:translate-y-0.5 transition-all whitespace-nowrap"
                >
                  {submitting ? 'Adopting buddy…' : 'Adopt My Animal Buddy!'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};