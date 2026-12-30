'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Library,
  ListOrdered,
  Sparkles,
} from 'lucide-react';
import { useExplorer } from '../../context/ExplorerContext';
import { fetchAnimalSubcollections } from '../../services/sanctuaryService';
import { StoryUpdate } from '../../types';
import { formatShortDate, getAnimalLocalTimeInfo } from '../../utils/wildlifeHelpers';
import { WildlifePhoto } from '../../components/WildlifePhoto';
import journalImage from '../../assets/images/journal.png';

type StorybookViewMode = 'cover' | 'animals' | 'entries' | 'page';

// Kid-friendly AI storybook library: Cover -> Animals TOC -> Buddy Entries TOC -> Single Page
export default function StorybookPage() {
  const {
    user,
    adoptedAnimals,
    selectedAnimal,
    stories,
    generatingStory,
    selectAnimal,
    loadAnimalDetails,
    generateStoryForAnimal,
    signIn,
  } = useExplorer();

  const [viewMode, setViewMode] = useState<StorybookViewMode>('cover');
  const [activeAnimalId, setActiveAnimalId] = useState<string | null>(null);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [storiesByAnimalId, setStoriesByAnimalId] = useState<Record<string, StoryUpdate[]>>({});
  const [loadingEntries, setLoadingEntries] = useState<boolean>(false);

  const activeBuddy = useMemo(
    () =>
      adoptedAnimals.find((animalItem) => animalItem.id === activeAnimalId) ||
      selectedAnimal ||
      null,
    [adoptedAnimals, activeAnimalId, selectedAnimal]
  );

  // Keep context's live stories synced into our per-buddy cache for the currently selected buddy
  useEffect(() => {
    if (!selectedAnimal?.id) return;
    setStoriesByAnimalId((previousMap) => ({
      ...previousMap,
      [selectedAnimal.id]: stories,
    }));
  }, [selectedAnimal?.id, stories]);

  useEffect(() => {
    if (!activeAnimalId && selectedAnimal?.id) {
      setActiveAnimalId(selectedAnimal.id);
    }
  }, [activeAnimalId, selectedAnimal?.id]);

  const handleOpenLibrary = () => {
    setViewMode('animals');
  };

  const handleSelectBuddyBook = async (animalId: string) => {
    setActiveAnimalId(animalId);
    setActiveStoryId(null);
    setViewMode('entries');
    selectAnimal(animalId);

    if (!user) return;
    if (storiesByAnimalId[animalId]) return;

    setLoadingEntries(true);
    try {
      const detail = await fetchAnimalSubcollections(user.uid, animalId);
      setStoriesByAnimalId((previousMap) => ({
        ...previousMap,
        [animalId]: detail.stories,
      }));
    } finally {
      setLoadingEntries(false);
    }
  };

  const handleWriteStoryForActiveBuddy = async () => {
    if (!activeBuddy) return;
    await generateStoryForAnimal(activeBuddy.id);
    if (user) {
      const detail = await fetchAnimalSubcollections(user.uid, activeBuddy.id);
      setStoriesByAnimalId((previousMap) => ({
        ...previousMap,
        [activeBuddy.id]: detail.stories,
      }));
      await loadAnimalDetails(activeBuddy.id);
    }
    setViewMode('entries');
  };

  if (!user) {
    return (
      <div
        style={{ borderRadius: '1.5rem' }}
        className="bg-[#FFFFFF] border-2 border-[#FDE68A] storybookShadow rounded-3xl p-12 text-center max-w-2xl mx-auto"
      >
        <BookOpen className="w-10 h-10 text-[#F59E0B] mx-auto" aria-hidden="true" />
        <h1 className="mt-4 fontDisplay text-3xl font-bold text-[#0F172A]">
          TrackTales Storybook
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          Sign in with Google to read playful children&apos;s stories about your adopted wild animals
          and their real adventures!
        </p>
        <button
          type="button"
          onClick={() => void signIn()}
          style={{ borderRadius: '1rem' }}
          className="mt-6 px-6 py-3 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] rounded-2xl meadowButtonShadow cursor-pointer"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  if (adoptedAnimals.length === 0 || !activeBuddy) {
    return (
      <div
        style={{ borderRadius: '1.5rem' }}
        className="bg-[#FFFFFF] border-2 border-[#FDE68A] storybookShadow rounded-3xl p-12 text-center max-w-2xl mx-auto"
      >
        <BookOpen className="w-10 h-10 text-[#F59E0B] mx-auto" aria-hidden="true" />
        <h1 className="mt-4 fontDisplay text-3xl font-bold text-[#0F172A]">
          Your Storybook Is Waiting!
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          Adopt your first wild animal buddy to start collecting short, imaginative stories with fun
          nature facts about everywhere they go.
        </p>
        <Link
          href="/explore"
          style={{ borderRadius: '1rem', textDecoration: 'none' }}
          className="mt-6 inline-block px-6 py-3 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] rounded-2xl meadowButtonShadow no-underline"
        >
          Find an Animal Buddy
        </Link>
      </div>
    );
  }

  const buddyStories = storiesByAnimalId[activeBuddy.id] ?? (activeBuddy.id === selectedAnimal?.id ? stories : []);
  const chronologicalStories = [...buddyStories].sort(
    (firstStory, secondStory) => firstStory.createdAtMs - secondStory.createdAtMs
  );
  const newestFirstEntries = chronologicalStories
    .map((storyEntry, entryIndex) => ({
      story: storyEntry,
      entryNumber: entryIndex + 1,
    }))
    .reverse();

  const currentPageIndex = Math.max(
    0,
    chronologicalStories.findIndex((storyItem) => storyItem.id === activeStoryId)
  );
  const selectedStoryPage =
    chronologicalStories.find((storyItem) => storyItem.id === activeStoryId) ||
    chronologicalStories[chronologicalStories.length - 1] ||
    null;

  const entryDate = selectedStoryPage ? new Date(selectedStoryPage.createdAtMs) : new Date();
  const explorerTimeText = entryDate.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  const animalTimeInfo = getAnimalLocalTimeInfo(activeBuddy.longitude, entryDate);

  return (
    <div className="space-y-8">
      {/* Header Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#FEF3C7] pb-6">
        <div>
          <h1 className="fontDisplay text-3xl sm:text-4xl font-bold text-[#0F172A]">
            TrackTales Storybook Library
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {viewMode === 'cover' && 'Tap the journal cover to open your animal Table of Contents.'}
            {viewMode === 'animals' && 'Table of Contents · Pick a buddy to see their journal entries.'}
            {viewMode === 'entries' &&
              `${activeBuddy.customName}'s Entries · Latest first, tap any title to read.`}
            {viewMode === 'page' &&
              `Reading ${activeBuddy.customName}'s tale · Entry ${currentPageIndex + 1} of ${chronologicalStories.length}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {viewMode === 'page' && (
            <button
              type="button"
              onClick={() => setViewMode('entries')}
              style={{ borderRadius: '9999px' }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#78350F] bg-[#FFFBEB] hover:bg-[#FEF3C7] border border-[#FCD34D] cursor-pointer"
            >
              <ListOrdered className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{activeBuddy.customName}&apos;s Entries</span>
            </button>
          )}

          {(viewMode === 'entries' || viewMode === 'page') && (
            <button
              type="button"
              onClick={() => setViewMode('animals')}
              style={{ borderRadius: '9999px' }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#0C4A6E] bg-[#F0F9FF] hover:bg-[#E0F2FE] border border-[#BAE6FD] cursor-pointer"
            >
              <Library className="w-3.5 h-3.5" aria-hidden="true" />
              <span>All Animals</span>
            </button>
          )}

          {viewMode !== 'cover' && (
            <button
              type="button"
              onClick={() => setViewMode('cover')}
              style={{ borderRadius: '9999px' }}
              className="px-4 py-2 text-xs font-bold text-[#475569] bg-[#FFFFFF] hover:bg-[#F8FAFC] border border-[#CBD5E1] cursor-pointer"
            >
              Close Book
            </button>
          )}
        </div>
      </div>

      {/* Stage 1: Large Journal Cover */}
      {viewMode === 'cover' && (
        <section
          style={{ borderRadius: '1.75rem' }}
          className="bg-[#FFFFFF] border-2 border-[#FDE68A] storybookShadow rounded-3xl p-8 sm:p-12 flex flex-col items-center text-center space-y-6 max-w-3xl mx-auto"
        >
          <button
            type="button"
            onClick={handleOpenLibrary}
            style={{ borderRadius: '1.5rem' }}
            className="group relative bg-[#FFFBEB] hover:bg-[#FEF3C7] border-2 border-[#F59E0B] p-8 transition-all hover:-translate-y-1 cursor-pointer"
          >
            <Image
              src={journalImage}
              alt="Open the TrackTales Storybook Library"
              width={240}
              height={280}
              className="w-48 sm:w-56 h-auto object-contain mx-auto group-hover:scale-105 transition-transform drop-shadow-md"
              preload
            />
            <span
              style={{ borderRadius: '9999px' }}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#B45309] text-[#FFFBEB] text-xs font-extrabold"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Open Table of Contents ({adoptedAnimals.length} Buddies)</span>
            </span>
          </button>

          <div className="space-y-1.5 max-w-md">
            <h2 className="fontDisplay text-2xl font-bold text-[#0F172A]">
              Welcome to the Explorer Shelf
            </h2>
            <p className="text-sm text-[#475569]">
              Tap the journal above to choose one of your animal buddies, then pick any story page
              from their journal.
            </p>
          </div>
        </section>
      )}

      {/* Stage 2: Animals Table of Contents */}
      {viewMode === 'animals' && (
        <section
          style={{ borderRadius: '1.5rem' }}
          className="bg-[#FFFFFF] border-2 border-[#FDE68A] storybookShadow rounded-3xl overflow-hidden max-w-4xl mx-auto"
        >
          <div className="px-6 py-4 bg-[#FFFBEB] border-b-2 border-[#FEF3C7] flex items-center justify-between gap-3">
            <div>
              <h2 className="fontDisplay text-xl font-bold text-[#0F172A]">
                Table of Contents · Animal Buddies
              </h2>
              <p className="text-xs text-[#475569]">
                Select a buddy to open their journal entries.
              </p>
            </div>
            <span className="fontMonoTabular text-xs font-bold text-[#92400E]">
              {adoptedAnimals.length} {adoptedAnimals.length === 1 ? 'Buddy' : 'Buddies'}
            </span>
          </div>

          <ol className="divide-y divide-[#FEF3C7] max-h-[420px] overflow-y-auto">
            {adoptedAnimals.map((animalItem, idx) => (
              <li key={animalItem.id}>
                <button
                  type="button"
                  onClick={() => void handleSelectBuddyBook(animalItem.id)}
                  className="w-full px-6 py-4 bg-[#FFFFFF] hover:bg-[#FFFBEB] flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="fontMonoTabular text-xs font-bold text-[#B45309] w-6 shrink-0">
                      {idx + 1}.
                    </span>
                    <div className="w-12 h-12 rounded-2xl overflow-hidden border border-[#E0F2FE] bg-[#F0F9FF] shrink-0">
                      <WildlifePhoto
                        src={animalItem.photoUrl}
                        category={animalItem.animalType}
                        alt={animalItem.customName}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="fontDisplay text-lg font-bold text-[#0F172A] truncate">
                        {animalItem.customName}
                      </p>
                      <p className="text-xs text-[#475569] truncate">
                        {animalItem.commonName} ·{' '}
                        <span className="fontMonoTabular">{animalItem.tagCode}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      style={{ borderRadius: '9999px' }}
                      className="px-3 py-1 bg-[#FEF3C7] text-[#78350F] fontMonoTabular text-xs font-bold"
                    >
                      {animalItem.storyCount} {animalItem.storyCount === 1 ? 'entry' : 'entries'}
                    </span>
                    <span className="text-xs font-bold text-[#B45309]">Open Entries →</span>
                  </div>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Stage 3: Selected Animal's Journal Entries TOC */}
      {viewMode === 'entries' && (
        <section
          style={{ borderRadius: '1.5rem' }}
          className="bg-[#FFFFFF] border-2 border-[#FDE68A] storybookShadow rounded-3xl overflow-hidden max-w-4xl mx-auto"
        >
          <div className="px-6 py-4 bg-[#FFFBEB] border-b-2 border-[#FEF3C7] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Image
                src={journalImage}
                alt=""
                width={36}
                height={44}
                className="w-9 h-11 object-contain shrink-0"
                aria-hidden="true"
              />
              <div>
                <h2 className="fontDisplay text-xl font-bold text-[#0F172A]">
                  {activeBuddy.customName}&apos;s Journal Entries
                </h2>
                <p className="text-xs text-[#475569]">
                  Latest entries first — tap any entry to flip to its page.
                </p>
              </div>
            </div>

            {activeBuddy.status === 'active' && (
              <button
                type="button"
                onClick={() => void handleWriteStoryForActiveBuddy()}
                disabled={generatingStory}
                style={{ borderRadius: '1rem' }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#451A03] bg-[#FCD34D] hover:bg-[#FBBF24] disabled:opacity-60 sunbeamButtonShadow cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {generatingStory ? 'Writing story…' : `Write Story for ${activeBuddy.customName}`}
                </span>
              </button>
            )}
          </div>

          <div className="p-6">
            {loadingEntries ? (
              <p className="text-center py-8 text-xs font-semibold text-[#64748B]">
                Opening {activeBuddy.customName}&apos;s entries…
              </p>
            ) : newestFirstEntries.length === 0 ? (
              <div className="text-center py-8 space-y-3">
                <p className="fontDisplay text-lg font-bold text-[#0F172A]">
                  No stories yet for {activeBuddy.customName}!
                </p>
                <p className="text-xs text-[#475569] max-w-md mx-auto">
                  Tap &ldquo;Write Story for {activeBuddy.customName}&rdquo; above to create the
                  first journal entry from {activeBuddy.currentLocation}.
                </p>
              </div>
            ) : (
              <ol className="divide-y divide-[#FEF3C7] border border-[#FEF3C7] rounded-2xl overflow-y-auto max-h-[370px]">
                {newestFirstEntries.map(({ story: storyEntry, entryNumber }) => (
                  <li key={storyEntry.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveStoryId(storyEntry.id);
                        setViewMode('page');
                      }}
                      className="w-full px-5 py-3.5 bg-[#FFFFFF] hover:bg-[#FFFBEB] flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] fontMonoTabular font-bold text-[#92400E]">
                          Entry {entryNumber} · {formatShortDate(storyEntry.createdAtMs)} ·{' '}
                          {storyEntry.locationSnapshot}
                        </p>
                        <p className="fontDisplay text-lg font-bold text-[#0F172A] truncate">
                          {storyEntry.title}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[#B45309] shrink-0">
                        Read Page →
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
      )}

      {/* Stage 4: Single Story Page */}
      {viewMode === 'page' && selectedStoryPage && (
        <article
          style={{ borderRadius: '1.75rem' }}
          className="bg-[#FFFFFF] border-2 border-[#FDE68A] storybookShadow rounded-3xl p-7 sm:p-10 space-y-5 max-w-4xl mx-auto"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#92400E] fontMonoTabular">
              Entry {currentPageIndex + 1} · {activeBuddy.customName} ({activeBuddy.commonName}) ·{' '}
              {formatShortDate(selectedStoryPage.createdAtMs)} ·{' '}
              {selectedStoryPage.locationSnapshot}
              <span className="text-[#B45309]">
                {' '}· Animal time: {animalTimeInfo.localTimeLabel} ({animalTimeInfo.timeOfDayLabel})
                {' '}· Your time: {explorerTimeText}
              </span>
            </p>
            <button
              type="button"
              onClick={() => setViewMode('entries')}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0369A1] hover:text-[#0C4A6E] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Entries</span>
            </button>
          </div>

          <h2 className="fontDisplay text-2xl sm:text-3xl font-bold text-[#0F172A] leading-tight [text-wrap:balance]">
            {selectedStoryPage.title}
          </h2>

          <p className="text-base font-bold text-[#166534] leading-relaxed">
            {selectedStoryPage.chapterSummary}
          </p>

          <div className="pt-1 text-base text-[#334155] leading-[1.8] space-y-4 max-w-[65ch] whitespace-pre-line">
            {selectedStoryPage.narrative}
          </div>

          <div className="pt-4 mt-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-4 text-xs text-[#334155] leading-relaxed">
            <span className="font-extrabold text-[#78350F]">Fun Nature Fact: </span>
            {selectedStoryPage.behaviorInsight}
          </div>

          {chronologicalStories.length > 1 && (
            <div className="pt-4 border-t border-[#FEF3C7] flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={currentPageIndex <= 0}
                onClick={() =>
                  setActiveStoryId(chronologicalStories[currentPageIndex - 1].id)
                }
                style={{ borderRadius: '0.875rem' }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#78350F] bg-[#FFFBEB] hover:bg-[#FEF3C7] disabled:opacity-40 border border-[#FCD34D] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>Previous Entry</span>
              </button>

              <button
                type="button"
                disabled={currentPageIndex >= chronologicalStories.length - 1}
                onClick={() =>
                  setActiveStoryId(chronologicalStories[currentPageIndex + 1].id)
                }
                style={{ borderRadius: '0.875rem' }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#78350F] bg-[#FFFBEB] hover:bg-[#FEF3C7] disabled:opacity-40 border border-[#FCD34D] cursor-pointer"
              >
                <span>Next Entry</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </article>
      )}
    </div>
  );
}