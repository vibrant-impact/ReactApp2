'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Search, MapPin, Heart, Check, RefreshCw, ArrowUpRight, Sparkles, X } from 'lucide-react';
import { useExplorer } from '../../context/ExplorerContext';
import { WildlifeCandidate } from '../../types';
import {
  ANIMAL_CATEGORIES,
  formatCoordinates,
  QUICK_LOCATIONS,
} from '../../utils/wildlifeHelpers';
import { WildlifePhoto } from '../../components/WildlifePhoto';
import exploreHeroImage from '../../assets/images/explore_hero.png';

interface SearchResponse {
  source: string;
  resolvedLocation: string;
  totalMatched: number;
  animals: WildlifeCandidate[];
}

// Search real iNaturalist wildlife sightings by place, animal name, or category
export default function ExplorePage() {
  const { adoptedAnimals, explorePreset, openAdoptModal, selectAnimal } = useExplorer();

  const [animalType, setAnimalType] = useState<string>(explorePreset?.type || 'All');
  const [locationInput, setLocationInput] = useState<string>(explorePreset?.location ?? '');
  const [speciesInput, setSpeciesInput] = useState<string>('');

  // Committed filters actually used in the last search so pills/heading stay accurate
  const [activeLocation, setActiveLocation] = useState<string>(explorePreset?.location ?? '');
  const [activeSpecies, setActiveSpecies] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<SearchResponse | null>(null);

  const runSearch = useCallback(
    async (typeValue: string, locationValue: string, queryValue: string) => {
      setLoading(true);
      setError(null);
      setActiveLocation(locationValue);
      setActiveSpecies(queryValue.trim());

      try {
        const queryParams = new URLSearchParams({
          type: typeValue,
          location: locationValue,
        });
        if (queryValue.trim()) {
          queryParams.set('q', queryValue.trim());
        }
        const response = await fetch(`/api/wildlife/search?${queryParams.toString()}`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data?.error || 'Could not load wildlife sightings.');
        }
        setResults(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to reach wildlife database.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const startType = explorePreset?.type || 'All';
    const startLocation = explorePreset?.location ?? '';
    setAnimalType(startType);
    setLocationInput(startLocation);
    setSpeciesInput('');
    void runSearch(startType, startLocation, '');
  }, [explorePreset, runSearch]);

  // Independent Place Search: clears animal text and switches to All Wildlife
  const handlePlaceSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPlace = locationInput.trim();
    setAnimalType('All');
    setSpeciesInput('');
    void runSearch('All', cleanedPlace, '');
  };

  // Independent Animal Search: searches worldwide with no forced place
  const handleAnimalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedSpecies = speciesInput.trim();
    setAnimalType('All');
    setLocationInput('');
    void runSearch('All', '', cleanedSpecies);
  };

  // Category tab click: filters clearly by animal group, independent of typed animal word
  const handleCategoryChange = (nextType: string) => {
    setAnimalType(nextType);
    setSpeciesInput('');
    void runSearch(nextType, activeLocation, '');
  };

  // Fun Place chip click: toggles off if already selected, otherwise shows all wildlife there
  const handleQuickLocation = (selectedLocation: string) => {
    const isAlreadyActive = activeLocation.toLowerCase() === selectedLocation.toLowerCase();
    const nextLocation = isAlreadyActive ? '' : selectedLocation;
    setLocationInput(nextLocation);
    setSpeciesInput('');
    setAnimalType('All');
    void runSearch('All', nextLocation, '');
  };

  const handleResetAll = () => {
    setAnimalType('All');
    setLocationInput('');
    setSpeciesInput('');
    void runSearch('All', '', '');
  };

  const adoptedBySource = new Map(adoptedAnimals.map((animal) => [animal.sourceId, animal]));
  const hasActiveFilters = animalType !== 'All' || Boolean(activeLocation) || Boolean(activeSpecies);

  const resultsHeading = (() => {
    if (activeSpecies && !activeLocation) {
      return `Worldwide sightings for “${activeSpecies}”`;
    }
    if (activeLocation && results?.resolvedLocation) {
      return `Animals spotted near ${results.resolvedLocation}`;
    }
    return 'Worldwide Wildlife Sightings';
  })();

  return (
    <div className="space-y-8">
      <section
        style={{ borderRadius: '1.5rem' }}
        className="bg-[#FFFFFF] border-2 border-[#BAE6FD] storybookShadow rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
      >
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5 bg-gradient-to-br from-[#F0F9FF] via-[#FFFFFF] to-[#ECFDF5]">
          <div className="space-y-2.5">
            <div
              style={{ borderRadius: '9999px' }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] border border-[#FCD34D] text-xs font-extrabold text-[#78350F]"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
              <span>TrackTales Wildlife Finder · Pick a Place or an Animal!</span>
            </div>

            <h1 className="fontDisplay text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] leading-tight [text-wrap:balance]">
              Where in the world do you want to spot wildlife today?
            </h1>

            <p className="text-sm sm:text-base text-[#475569] max-w-2xl leading-relaxed">
              Search a park, forest, or country to see who lives there—or search any animal name
              to spot it anywhere on Earth!
            </p>
          </div>

          <div
            style={{ borderRadius: '1.25rem' }}
            className="bg-[#FFFFFF] rounded-2xl p-4 shadow-sm border-2 border-[#E0F2FE] space-y-3"
          >
            {/* Place Search Bar */}
            <form onSubmit={handlePlaceSearch} className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor="location-input"
                  className="block text-xs font-bold text-[#0369A1] mb-1"
                >
                  Search by Place or Habitat
                </label>
                <div className="relative">
                  <MapPin
                    className="w-4 h-4 text-[#0284C7] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="location-input"
                    type="text"
                    value={locationInput}
                    onChange={(e) => setLocationInput(e.target.value)}
                    placeholder="Yellowstone, Banff, Botswana, Arctic…"
                    style={{ borderRadius: '0.75rem' }}
                    className="w-full pl-10 pr-3 py-2.5 text-sm font-semibold text-[#0F172A] bg-[#F0F9FF]/70 border-2 border-[#E0F2FE] rounded-xl focus:outline-none focus:bg-[#FFFFFF] focus:border-[#0284C7]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                style={{ borderRadius: '1rem' }}
                className="sm:w-36 py-2.5 px-4 text-sm font-bold text-[#FFFFFF] bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-60 rounded-2xl active:translate-y-0.5 transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <MapPin className="w-4 h-4" aria-hidden="true" />
                <span>{loading ? 'Looking…' : 'Explore Place'}</span>
              </button>
            </form>

            <div className="flex items-center gap-3 text-[11px] font-bold text-[#94A3B8]">
              <div className="h-px flex-1 bg-[#E0F2FE]" />
              <span>OR</span>
              <div className="h-px flex-1 bg-[#E0F2FE]" />
            </div>

            {/* Animal Search Bar */}
            <form onSubmit={handleAnimalSearch} className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor="species-input"
                  className="block text-xs font-bold text-[#15803D] mb-1"
                >
                  Search by Animal Name (Worldwide)
                </label>
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-[#16A34A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="species-input"
                    type="text"
                    value={speciesInput}
                    onChange={(e) => setSpeciesInput(e.target.value)}
                    placeholder="Polar bear, Penguin, Owl, Sea turtle…"
                    style={{ borderRadius: '0.75rem' }}
                    className="w-full pl-10 pr-3 py-2.5 text-sm font-semibold text-[#0F172A] bg-[#ECFDF5]/60 border-2 border-[#D1FAE5] rounded-xl focus:outline-none focus:bg-[#FFFFFF] focus:border-[#16A34A]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                style={{ borderRadius: '1rem' }}
                className="sm:w-36 py-2.5 px-4 text-sm font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 rounded-2xl meadowButtonShadow active:translate-y-0.5 transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>{loading ? 'Looking…' : 'Find Animal'}</span>
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full bg-[#E0F2FE]">
          <img
            src={exploreHeroImage.src}
            alt="Illustrated globe surrounded by junior explorers and wildlife from the Arctic, Savanna, Jungle, Ocean, and Australian Outback"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
        </div>
      </section>

      <section className="space-y-4">
        <div
          style={{ borderRadius: '1.25rem' }}
          className="bg-[#FFFFFF] border-2 border-[#E0F2FE] p-4 sm:p-5 space-y-4"
        >
          {/* Row 1: Fun Places */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[#0369A1]">
                Quick Places to Visit
              </span>
              <span className="text-[11px] font-semibold text-[#64748B]">
                Tap a place to jump there (tap again to clear)
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {QUICK_LOCATIONS.map((spot) => {
                const isSelected = activeLocation.toLowerCase() === spot.toLowerCase();
                return (
                  <button
                    key={spot}
                    type="button"
                    onClick={() => handleQuickLocation(spot)}
                    style={{ borderRadius: '9999px' }}
                    className={`explorePlaceChip px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'bg-[#FEF3C7] text-[#78350F] border-2 border-[#F59E0B] shadow-sm'
                        : 'bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] hover:border-[#7DD3FC] hover:text-[#0C4A6E]'
                    }`}
                  >
                    {spot}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="h-px bg-[#E0F2FE]" />

          {/* Row 2: Animal Group Tabs */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[#15803D]">
                Browse by Animal Group
              </span>
              <span className="text-[11px] font-semibold text-[#64748B]">
                {activeLocation ? `Showing in ${activeLocation}` : 'Showing worldwide'}
              </span>
            </div>
            <div
              role="tablist"
              aria-label="Filter by animal type"
              style={{ borderRadius: '9999px' }}
              className="flex items-center gap-1.5 p-1.5 bg-[#E0F2FE]/80 rounded-full overflow-x-auto"
            >
              {ANIMAL_CATEGORIES.map((category) => {
                const active = animalType === category.id;
                return (
                  <button
                    key={category.id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => handleCategoryChange(category.id)}
                    style={{ borderRadius: '9999px' }}
                    className={`exploreCategoryTab px-4 py-2 text-xs font-bold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] ${
                      active
                        ? 'bg-[#FFFFFF] text-[#166534] shadow-sm'
                        : 'text-[#334155] hover:text-[#020617]'
                    }`}
                  >
                    {category.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Active Filter Pills & Results Header */}
        <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
          <div className="space-y-2">
            <h2 className="fontDisplay text-2xl sm:text-3xl font-bold text-[#0F172A]">
              {resultsHeading}
            </h2>
            <p className="text-xs font-semibold text-[#64748B] tabular-nums">
              {loading
                ? 'Searching real nature sightings…'
                : results
                  ? `${results.animals.length} animals shown · ${results.totalMatched.toLocaleString()} real sightings matched`
                  : 'Pick a place or animal to explore.'}
            </p>

            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] font-bold text-[#64748B]">Active filters:</span>

                {activeLocation && (
                  <button
                    type="button"
                    onClick={() => {
                      setLocationInput('');
                      void runSearch(animalType, '', activeSpecies);
                    }}
                    style={{ borderRadius: '9999px' }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-[#E0F2FE] text-[#0C4A6E] hover:bg-[#BAE6FD] cursor-pointer"
                  >
                    <span>Place: {activeLocation}</span>
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}

                {activeSpecies && (
                  <button
                    type="button"
                    onClick={() => {
                      setSpeciesInput('');
                      void runSearch(animalType, activeLocation, '');
                    }}
                    style={{ borderRadius: '9999px' }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-[#DCFCE7] text-[#166534] hover:bg-[#BBF7D0] cursor-pointer"
                  >
                    <span>Animal: {activeSpecies}</span>
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}

                {animalType !== 'All' && (
                  <button
                    type="button"
                    onClick={() => handleCategoryChange('All')}
                    style={{ borderRadius: '9999px' }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-[#FEF3C7] text-[#78350F] hover:bg-[#FDE68A] cursor-pointer"
                  >
                    <span>Group: {animalType}</span>
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleResetAll}
                  className="text-[11px] font-bold text-[#0369A1] hover:underline cursor-pointer ml-1"
                >
                  Reset all
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => void runSearch(animalType, activeLocation, activeSpecies)}
            disabled={loading}
            style={{ borderRadius: '9999px' }}
            className="exploreLookAgainButton inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#0C4A6E] bg-[#FFFFFF] border-2 border-[#BAE6FD] hover:bg-[#F0F9FF] rounded-full transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Look again</span>
          </button>
        </div>

        {error && (
          <div
            style={{ borderRadius: '1rem' }}
            className="bg-[#FFFFFF] border-2 border-[#FECDD3] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <p className="fontDisplay text-base font-bold text-[#9F1239]">
                Oops! We could not reach the wildlife map right now.
              </p>
              <p className="mt-1 text-xs text-[#475569]">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => void runSearch(animalType, activeLocation, activeSpecies)}
              style={{ borderRadius: '1rem' }}
              className="px-4 py-2 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] rounded-2xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              Try again
            </button>
          </div>
        )}

        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                style={{ borderRadius: '1.5rem' }}
                className="bg-[#FFFFFF] border-2 border-[#E0F2FE] rounded-3xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#E0F2FE]" />
                <div className="p-5 space-y-3">
                  <div className="h-5 w-2/3 bg-[#E2E8F0] rounded-lg" />
                  <div className="h-3.5 w-1/2 bg-[#F1F5F9] rounded-lg" />
                  <div className="h-3.5 w-3/4 bg-[#F1F5F9] rounded-lg" />
                  <div className="pt-2 h-10 bg-[#D1FAE5]/70 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && !error && results && results.animals.length === 0 && (
          <div
            style={{ borderRadius: '1.5rem' }}
            className="bg-[#FFFFFF] border-2 border-[#E0F2FE] rounded-3xl p-12 text-center"
          >
            <h3 className="fontDisplay text-xl font-bold text-[#0F172A]">
              No animals were hiding there!
            </h3>
            <p className="mt-2 text-sm text-[#475569] max-w-md mx-auto">
              Try resetting your filters or searching by animal name worldwide.
            </p>
            <button
              type="button"
              onClick={handleResetAll}
              style={{ borderRadius: '1rem' }}
              className="mt-5 px-5 py-2.5 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] rounded-2xl meadowButtonShadow cursor-pointer"
            >
              Show Worldwide Wildlife
            </button>
          </div>
        )}

        {!loading && !error && results && results.animals.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {results.animals.map((candidate) => {
              const existingAdoption = adoptedBySource.get(candidate.sourceId);
              return (
                <article
                  key={candidate.sourceId}
                  style={{ borderRadius: '1.5rem' }}
                  className="exploreCardShell bg-[#FFFFFF] border-2 border-[#E0F2FE] hover:border-[#6EE7B7] storybookShadow rounded-3xl overflow-hidden flex flex-col transition-all hover:-translate-y-1"
                >
                  <div className="aspect-[4/3] bg-[#F0F9FF] overflow-hidden">
                    <WildlifePhoto
                      src={candidate.photoUrl}
                      category={candidate.animalType}
                      alt={`${candidate.commonName} (${candidate.scientificName})`}
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold text-[#0369A1]">
                        <span>{candidate.animalType}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{candidate.conservationStatus}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums text-[#64748B]">{candidate.observedOn}</span>
                      </p>

                      <h3 className="mt-1.5 fontDisplay text-xl font-bold text-[#0F172A] leading-snug">
                        {candidate.commonName}
                      </h3>
                      <p className="text-xs italic text-[#64748B]">{candidate.scientificName}</p>

                      <div className="mt-3 pt-3 border-t border-[#E0F2FE] space-y-1 text-xs text-[#475569]">
                        <p className="font-semibold truncate" title={candidate.locationName}>
                          {candidate.locationName}
                        </p>
                        <p className="fontMonoTabular text-[11px] text-[#64748B]">
                          {formatCoordinates(candidate.latitude, candidate.longitude)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      {existingAdoption ? (
                        <Link
                          href={`/my-animals/${existingAdoption.id}`}
                          onClick={() => selectAnimal(existingAdoption.id)}
                          style={{ borderRadius: '1rem', textDecoration: 'none' }}
                          className="exploreAdoptButton flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-[#064E3B] bg-[#ECFDF5] hover:bg-[#D1FAE5] border-2 border-[#A7F3D0] rounded-2xl no-underline transition-colors whitespace-nowrap"
                        >
                          <Check className="w-4 h-4" aria-hidden="true" />
                          <span>My Buddy: {existingAdoption.customName}</span>
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openAdoptModal(candidate)}
                          style={{ borderRadius: '1rem' }}
                          className="exploreAdoptButton flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] rounded-2xl meadowButtonShadow active:translate-y-0.5 transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] focus-visible:ring-offset-1"
                        >
                          <Heart className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Adopt &amp; Name</span>
                        </button>
                      )}

                      {candidate.wikipediaUrl && (
                        <a
                          href={candidate.wikipediaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Learn more about ${candidate.commonName}`}
                          style={{ borderRadius: '1rem', textDecoration: 'none' }}
                          className="p-2.5 text-[#0369A1] hover:text-[#082F49] border-2 border-[#E0F2FE] hover:bg-[#F0F9FF] rounded-2xl transition-colors"
                        >
                          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}