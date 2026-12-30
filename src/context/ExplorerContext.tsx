'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser } from '../firebase';
import {
  AdoptedAnimal,
  Milestone,
  MilestoneCategory,
  StoryUpdate,
  TrackingLog,
  WildlifeCandidate,
} from '../types';
import {
  adoptWildAnimal,
  completeMilestone,
  createCustomMilestone,
  ensureUserProfile,
  fetchAdoptedAnimals,
  fetchAnimalSubcollections,
  recordTrackingUpdate,
  releaseAdoptedAnimal,
  removeAdoptedAnimal,
  renameAdoptedAnimal,
  resetTrailLogs,
  saveStoryUpdate,
  syncExplorerBadges,
} from '../services/sanctuaryService';
import { TopNavigation } from '../components/TopNavigation';
import { AdoptModal } from '../components/AdoptModal';
import { DeleteAnimalModal } from '../components/DeleteAnimalModal';
import { ErrorBoundary } from '../components/ErrorBoundary';

interface ExplorerPreset {
  location: string;
  type: string;
}

interface TrackingUpdatePayload {
  locationName: string;
  latitude: number;
  longitude: number;
  weather: string;
  activity: string;
  observationNotes: string;
  vitalityScore: number;
  activityScore: number;
  foragingScore: number;
  habitatScore: number;
}

interface ExplorerContextValue {
  user: User | null;
  authReady: boolean;
  adoptedAnimals: AdoptedAnimal[];
  selectedAnimal: AdoptedAnimal | null;
  selectedAnimalId: string | null;
  logs: TrackingLog[];
  stories: StoryUpdate[];
  milestones: Milestone[];
  loadingSubcollections: boolean;
  generatingStory: boolean;
  explorePreset: ExplorerPreset | null;
  setExplorePreset: (preset: ExplorerPreset | null) => void;
  selectAnimal: (animalId: string | null) => void;
  loadAnimalDetails: (animalId: string) => Promise<void>;
  openAdoptModal: (candidate: WildlifeCandidate) => void;
  requestDeleteAnimal: (animal: AdoptedAnimal) => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  renameAnimal: (animalId: string, customName: string, notes: string) => Promise<void>;
  releaseAnimal: (animalId: string) => Promise<void>;
  resetAnimalTrail: (animalId: string) => Promise<void>;
  logTrackingStop: (animalId: string, payload: TrackingUpdatePayload) => Promise<void>;
  generateStoryForAnimal: (animalId: string, customPrompt?: string) => Promise<void>;
  addCustomMilestone: (
    animalId: string,
    payload: { title: string; description: string; category: MilestoneCategory }
  ) => Promise<void>;
  markMilestoneEarned: (animalId: string, milestoneId: string) => Promise<void>;
  showNotice: (type: 'success' | 'error', text: string) => void;
}

function getTimeOfDayBadgeTitles(timestampMs: number = Date.now()): string[] {
  const hour = new Date(timestampMs).getHours();
  if (hour >= 18 || hour < 5) return ['night owl'];
  if (hour >= 5 && hour < 9) return ['dawn explorer'];
  return [];
}

async function unlockMatchingMilestones(params: {
  userId: string;
  animal: AdoptedAnimal;
  milestones: Milestone[];
  targetTitleSubstrings: string[];
}): Promise<number> {
  const { userId, animal, milestones, targetTitleSubstrings } = params;
  const normalizedTargets = targetTitleSubstrings.map((item) => item.toLowerCase());

  const matches = milestones.filter(
    (milestone) =>
      milestone.status !== 'achieved' &&
      normalizedTargets.some((needle) => milestone.title.toLowerCase().includes(needle))
  );

  for (const match of matches) {
    await completeMilestone(userId, animal, match.id);
  }
  return matches.length;
}

const ExplorerContext = createContext<ExplorerContextValue | null>(null);

// Central client provider managing auth, Firestore buddies, subcollections, and modals across routes
export function ExplorerProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [explorePreset, setExplorePreset] = useState<ExplorerPreset | null>(null);

  const [adoptedAnimals, setAdoptedAnimals] = useState<AdoptedAnimal[]>([]);
  const [selectedAnimalId, setSelectedAnimalId] = useState<string | null>(null);
  const [logs, setLogs] = useState<TrackingLog[]>([]);
  const [stories, setStories] = useState<StoryUpdate[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loadingSubcollections, setLoadingSubcollections] = useState<boolean>(false);

  const [pendingAdoptCandidate, setPendingAdoptCandidate] = useState<WildlifeCandidate | null>(
    null
  );
  const [adopting, setAdopting] = useState<boolean>(false);
  const [pendingDeleteAnimal, setPendingDeleteAnimal] = useState<AdoptedAnimal | null>(null);
  const [deletingAnimal, setDeletingAnimal] = useState<boolean>(false);
  const [generatingStory, setGeneratingStory] = useState<boolean>(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const syncedBuddyIdsRef = useRef<Set<string>>(new Set());

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const refreshAnimals = useCallback(async (uid: string, preferredId?: string | null) => {
    const animalList = await fetchAdoptedAnimals(uid);
    setAdoptedAnimals(animalList);
    if (preferredId && animalList.some((animal) => animal.id === preferredId)) {
      setSelectedAnimalId(preferredId);
    } else if (animalList.length > 0) {
      setSelectedAnimalId((currentId) =>
        currentId && animalList.some((animal) => animal.id === currentId)
          ? currentId
          : animalList[0].id
      );
    } else {
      setSelectedAnimalId(null);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          await ensureUserProfile(nextUser.uid, nextUser.displayName || 'Junior Explorer');
          await refreshAnimals(nextUser.uid);
        } catch (err) {
          showNotice(
            'error',
            err instanceof Error ? err.message : 'Unable to load your adopted animals.'
          );
        }
      } else {
        syncedBuddyIdsRef.current.clear();
        setAdoptedAnimals([]);
        setSelectedAnimalId(null);
        setLogs([]);
        setStories([]);
        setMilestones([]);
      }
    });
    return unsubscribe;
  }, [refreshAnimals, showNotice]);

  const loadAnimalDetails = useCallback(
    async (animalId: string) => {
      if (!user || !animalId) return;
      setLoadingSubcollections(true);
      try {
        const detail = await fetchAnimalSubcollections(user.uid, animalId);
        let resolvedMilestones = detail.milestones;

        const targetAnimal = adoptedAnimals.find((item) => item.id === animalId);
        if (targetAnimal && !syncedBuddyIdsRef.current.has(animalId)) {
          syncedBuddyIdsRef.current.add(animalId);
          resolvedMilestones = await syncExplorerBadges(user.uid, animalId, {
            safeLocation: targetAnimal.currentLocation,
            safeTag: targetAnimal.tagCode,
            initialVitality: targetAnimal.vitalityScore,
            conservationStatus: targetAnimal.conservationStatus || '',
          });
        }

        setLogs(detail.logs);
        setStories(detail.stories);
        setMilestones(resolvedMilestones);
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Could not load travel stops and stories.'
        );
      } finally {
        setLoadingSubcollections(false);
      }
    },
    [user, adoptedAnimals, showNotice]
  );

  useEffect(() => {
    if (!authReady || !user || !selectedAnimalId) {
      setLogs([]);
      setStories([]);
      setMilestones([]);
      return;
    }
    void loadAnimalDetails(selectedAnimalId);
  }, [authReady, user, selectedAnimalId, loadAnimalDetails]);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Sign-in was cancelled or blocked.'
      );
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    showNotice('success', 'Signed out of TrackTales.');
  };

  const handleConfirmAdopt = async (payload: {
    customName: string;
    tagCode: string;
    notes: string;
  }) => {
    if (!user || !pendingAdoptCandidate) return;
    setAdopting(true);
    try {
      const created = await adoptWildAnimal({
        uid: user.uid,
        candidate: pendingAdoptCandidate,
        customName: payload.customName,
        tagCode: payload.tagCode,
        notes: payload.notes,
      });
      await refreshAnimals(user.uid, created.id);
      setPendingAdoptCandidate(null);
      showNotice('success', `Hooray! ${created.customName} joined TrackTales!`);
      router.push(`/my-animals/${created.id}`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Failed to adopt animal.');
    } finally {
      setAdopting(false);
    }
  };

  const handleRenameAnimal = async (animalId: string, customName: string, notes: string) => {
    if (!user) return;
    await renameAdoptedAnimal(user.uid, animalId, customName, notes);
    await refreshAnimals(user.uid, animalId);
    showNotice('success', `Saved changes for ${customName}!`);
  };

  const handleReleaseAnimal = async (animalId: string) => {
    if (!user) return;
    await releaseAdoptedAnimal(user.uid, animalId);
    await refreshAnimals(user.uid, animalId);
    showNotice('success', 'Animal buddy archived in your memories.');
  };

  const handleConfirmDeleteAnimal = async () => {
    if (!user || !pendingDeleteAnimal) return;
    const targetAnimal = pendingDeleteAnimal;
    setDeletingAnimal(true);
    try {
      await removeAdoptedAnimal(user.uid, targetAnimal.id);
      syncedBuddyIdsRef.current.delete(targetAnimal.id);
      const keepId = selectedAnimalId === targetAnimal.id ? null : selectedAnimalId;
      await refreshAnimals(user.uid, keepId);
      setPendingDeleteAnimal(null);
      showNotice('success', `${targetAnimal.customName} was removed from TrackTales.`);
      if (selectedAnimalId === targetAnimal.id) {
        router.push('/my-animals');
      }
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to delete this animal right now.'
      );
    } finally {
      setDeletingAnimal(false);
    }
  };

  const handleLogTrackingStop = async (animalId: string, payload: TrackingUpdatePayload) => {
    if (!user) return;
    const targetAnimal = adoptedAnimals.find((item) => item.id === animalId);
    if (!targetAnimal) return;

    const result = await recordTrackingUpdate({
      uid: user.uid,
      animal: targetAnimal,
      existingMilestones: milestones,
      ...payload,
    });

    const pingBadgeTargets = getTimeOfDayBadgeTitles();
    let timeBadgeCount = 0;
    if (pingBadgeTargets.length > 0) {
      timeBadgeCount = await unlockMatchingMilestones({
        userId: user.uid,
        animal: {
          ...targetAnimal,
          milestoneCount: targetAnimal.milestoneCount + result.newlyAchievedCount,
        },
        milestones,
        targetTitleSubstrings: pingBadgeTargets,
      });
    }

    await Promise.all([refreshAnimals(user.uid, animalId), loadAnimalDetails(animalId)]);

    const totalNewBadges = result.newlyAchievedCount + timeBadgeCount;
    showNotice(
      'success',
      totalNewBadges > 0
        ? `Ping saved (+${result.log.distanceDeltaKm.toFixed(1)} km) and ${totalNewBadges} new badge earned!`
        : `Ping saved (+${result.log.distanceDeltaKm.toFixed(1)} km)!`
    );
  };

  const handleResetAnimalTrail = async (animalId: string) => {
    if (!user) return;
    const targetAnimal = adoptedAnimals.find((item) => item.id === animalId);
    if (!targetAnimal) return;

    try {
      await resetTrailLogs(user.uid, targetAnimal);
      await Promise.all([refreshAnimals(user.uid, animalId), loadAnimalDetails(animalId)]);
      showNotice(
        'success',
        `Started a fresh trail for ${targetAnimal.customName}! Ready for new pings.`
      );
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to reset this trail right now.'
      );
    }
  };

  const handleGenerateStoryForAnimal = async (animalId: string, customPrompt?: string) => {
    if (!user) return;
    const targetAnimal = adoptedAnimals.find((item) => item.id === animalId);
    if (!targetAnimal) return;

    setGeneratingStory(true);
    try {
      const cleanedPrompt = String(customPrompt ?? '').trim().slice(0, 220);
      const response = await fetch('/api/stories/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customName: targetAnimal.customName,
          commonName: targetAnimal.commonName,
          scientificName: targetAnimal.scientificName,
          animalType: targetAnimal.animalType,
          conservationStatus: targetAnimal.conservationStatus,
          observedOn: targetAnimal.observedOn,
          originLocation: targetAnimal.originLocation,
          currentLocation: targetAnimal.currentLocation,
          latitude: targetAnimal.latitude,
          longitude: targetAnimal.longitude,
          explorerLocalTime: new Date().toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
          }),
          distanceKm: targetAnimal.distanceKm,
          healthStatus: targetAnimal.healthStatus,
          vitalityScore: targetAnimal.vitalityScore,
          activityScore: targetAnimal.activityScore,
          foragingScore: targetAnimal.foragingScore,
          habitatScore: targetAnimal.habitatScore,
          customPrompt: cleanedPrompt || undefined,
          recentLogs: logs.slice(0, 6),
          achievedMilestones: milestones.filter((item) => item.status === 'achieved'),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not write a new story right now.');
      }

      await saveStoryUpdate({
        uid: user.uid,
        animal: targetAnimal,
        existingMilestones: milestones,
        trackingLogId: logs[0]?.id || '',
        title: data.title,
        chapterSummary: data.chapterSummary,
        narrative: data.narrative,
        behaviorInsight: data.behaviorInsight,
      });

      const storyBadgeTargets = [
        ...getTimeOfDayBadgeTitles(),
        ...(cleanedPrompt ? ['storyteller spark', 'prompt'] : []),
      ];
      if (storyBadgeTargets.length > 0) {
        await unlockMatchingMilestones({
          userId: user.uid,
          animal: targetAnimal,
          milestones,
          targetTitleSubstrings: storyBadgeTargets,
        });
      }

      await Promise.all([refreshAnimals(user.uid, animalId), loadAnimalDetails(animalId)]);
      showNotice('success', `A brand-new TrackTales story is ready for ${targetAnimal.customName}!`);
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to create a story update.'
      );
    } finally {
      setGeneratingStory(false);
    }
  };

  const handleAddCustomMilestone = async (
    animalId: string,
    payload: { title: string; description: string; category: MilestoneCategory }
  ) => {
    if (!user) return;
    await createCustomMilestone({
      uid: user.uid,
      adoptionId: animalId,
      ...payload,
    });
    await loadAnimalDetails(animalId);
    showNotice('success', `New badge goal "${payload.title}" added!`);
  };

  const handleMarkMilestoneEarned = async (animalId: string, milestoneId: string) => {
    if (!user) return;
    const targetAnimal = adoptedAnimals.find((item) => item.id === animalId);
    if (!targetAnimal) return;
    await completeMilestone(user.uid, targetAnimal, milestoneId);
    await Promise.all([refreshAnimals(user.uid, animalId), loadAnimalDetails(animalId)]);
    showNotice('success', 'Awesome! Explorer badge earned!');
  };

  const selectedAnimal =
    adoptedAnimals.find((animal) => animal.id === selectedAnimalId) || adoptedAnimals[0] || null;

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F6FAFF] text-[#0F172A]">
        <TopNavigation
          user={user}
          authReady={authReady}
          adoptedCount={adoptedAnimals.length}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
        />

        {notice && (
          <div
            role="status"
            className={`border-b-2 text-xs font-bold px-4 py-2.5 text-center ${
              notice.type === 'error'
                ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#9F1239]'
                : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
            }`}
          >
            {notice.text}
          </div>
        )}

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <ExplorerContext.Provider
            value={{
              user,
              authReady,
              adoptedAnimals,
              selectedAnimal,
              selectedAnimalId: selectedAnimal?.id || null,
              logs,
              stories,
              milestones,
              loadingSubcollections,
              generatingStory,
              explorePreset,
              setExplorePreset,
              selectAnimal: (animalId) => setSelectedAnimalId(animalId),
              loadAnimalDetails,
              openAdoptModal: (candidate) => setPendingAdoptCandidate(candidate),
              requestDeleteAnimal: (animal) => setPendingDeleteAnimal(animal),
              signIn: handleSignIn,
              signOut: handleSignOut,
              renameAnimal: handleRenameAnimal,
              releaseAnimal: handleReleaseAnimal,
              resetAnimalTrail: handleResetAnimalTrail,
              logTrackingStop: handleLogTrackingStop,
              generateStoryForAnimal: handleGenerateStoryForAnimal,
              addCustomMilestone: handleAddCustomMilestone,
              markMilestoneEarned: handleMarkMilestoneEarned,
              showNotice,
            }}
          >
            {children}
          </ExplorerContext.Provider>
        </main>

        <footer className="border-t-2 border-[#E0F2FE] bg-[#FFFFFF] mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-semibold text-[#64748B]">
            <p>TrackTales · Elementary Wildlife Explorer Club & AI Storybook</p>
            <p>Real wild sightings via iNaturalist · Kid-friendly tales via Gemini</p>
          </div>
        </footer>

        <AdoptModal
          candidate={pendingAdoptCandidate}
          user={user}
          submitting={adopting}
          onClose={() => setPendingAdoptCandidate(null)}
          onSignIn={handleSignIn}
          onConfirmAdopt={handleConfirmAdopt}
        />

        <DeleteAnimalModal
          animal={pendingDeleteAnimal}
          deleting={deletingAnimal}
          onCancel={() => setPendingDeleteAnimal(null)}
          onConfirmDelete={handleConfirmDeleteAnimal}
        />
      </div>
    </ErrorBoundary>
  );
}

// Custom hook to access the ExplorerContext, ensuring it's used within the provider
export function useExplorer(): ExplorerContextValue {
  const ctx = useContext(ExplorerContext);
  if (!ctx) {
    throw new Error('useExplorer must be used inside ExplorerProvider.');
  }
  return ctx;
}