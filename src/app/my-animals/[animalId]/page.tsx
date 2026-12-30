'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Radio,
  BookOpen,
  Edit3,
  Check,
  X,
  Archive,
  Trash2,
  Sparkles,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  ListOrdered,
  Map as MapIcon,
  HeartPulse,
  Award,
} from 'lucide-react';
import { useExplorer } from '../../../context/ExplorerContext';
import { BLUEPRINT_LIMITS, HealthStatus, StoryUpdate } from '../../../types';
import { formatCoordinates, formatDateTime, formatShortDate } from '../../../utils/wildlifeHelpers';
import { resolveBadgeImage } from '../../../utils/badgeAssets';
import { WildlifePhoto } from '../../../components/WildlifePhoto';
import { TelemetryRoutePlot } from '../../../components/TelemetryRoutePlot';
import { HealthTrendChart } from '../../../components/HealthTrendChart';
import journalImage from '../../../assets/images/journal.png';

function HealthStatusLabel({ status }: { status: HealthStatus }) {
  if (status === 'Alert') {
    return <span className="font-bold text-[#BE123C]">✖ Needs Care</span>;
  }
  if (status === 'Monitoring') {
    return <span className="font-bold text-[#B45309]">▲ Watch Closely</span>;
  }
  return <span className="font-bold text-[#15803D]">● Feeling Great</span>;
}

type BuddyTabKey = 'map' | 'journal' | 'health' | 'badges';
type JournalViewMode = 'closed' | 'contents' | 'page';

function getAnimalLocalTimeInfo(
  longitude: number,
  now: Date = new Date()
): {
  localTimeLabel: string;
  timeOfDayLabel: 'morning' | 'afternoon' | 'evening' | 'night';
} {
  const safeLongitude = Number.isNaN(longitude) ? 0 : Math.max(-180, Math.min(180, longitude));
  const utcOffsetHours = Math.round(safeLongitude / 15);
  const shiftedDate = new Date(now.getTime() + utcOffsetHours * 60 * 60 * 1000);

  const hour = shiftedDate.getUTCHours();
  const minute = String(shiftedDate.getUTCMinutes()).padStart(2, '0');
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  const sign = utcOffsetHours >= 0 ? '+' : '';

  let timeOfDayLabel: 'morning' | 'afternoon' | 'evening' | 'night' = 'afternoon';
  if (hour >= 5 && hour < 12) timeOfDayLabel = 'morning';
  else if (hour >= 12 && hour < 17) timeOfDayLabel = 'afternoon';
  else if (hour >= 17 && hour < 21) timeOfDayLabel = 'evening';
  else timeOfDayLabel = 'night';

  return {
    localTimeLabel: `${displayHour}:${minute} ${period} (UTC${sign}${utcOffsetHours})`,
    timeOfDayLabel,
  };
}

// Dedicated buddy workspace with tabs for Map & Logbook, Journal, Health, and Badges
export default function BuddyDetailPage() {
  const params = useParams<{ animalId: string }>();
  const animalId = params?.animalId || '';

  const {
    user,
    adoptedAnimals,
    logs,
    stories,
    milestones,
    loadingSubcollections,
    generatingStory,
    selectAnimal,
    signIn,
    renameAnimal,
    releaseAnimal,
    requestDeleteAnimal,
    logTrackingStop,
    resetAnimalTrail,
    generateStoryForAnimal,
    markMilestoneEarned,
    addCustomMilestone,
  } = useExplorer();

  const buddy = adoptedAnimals.find((item) => item.id === animalId) || null;

  const [activeTab, setActiveTab] = useState<BuddyTabKey>('map');

  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editNotes, setEditNotes] = useState('');

  const [quickPinging, setQuickPinging] = useState(false);
  const [showCustomPromptBox, setShowCustomPromptBox] = useState(false);
  const [customStoryPrompt, setCustomStoryPrompt] = useState('');

  const [journalView, setJournalView] = useState<JournalViewMode>('closed');
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);

  const [logbookExpanded, setLogbookExpanded] = useState(true);
  const [confirmFreshTrail, setConfirmFreshTrail] = useState(false);

  const [showCustomGoalForm, setShowCustomGoalForm] = useState(false);
  const [customGoalTitle, setCustomGoalTitle] = useState('');
  const [customGoalDescription, setCustomGoalDescription] = useState('');
  const [savingCustomGoal, setSavingCustomGoal] = useState(false);

  useEffect(() => {
    if (!user || !animalId) return;
    selectAnimal(animalId);
  }, [user, animalId, selectAnimal]);

  useEffect(() => {
    if (!buddy) return;
    setActiveTab('map');
    setEditName(buddy.customName);
    setEditNotes(buddy.notes);
    setEditingProfile(false);
    setShowCustomPromptBox(false);
    setCustomStoryPrompt('');
    setJournalView('closed');
    setActiveStoryId(null);
    setConfirmFreshTrail(false);
  }, [buddy]);

  const orderedStories = useMemo(() => {
    const sorted = [...stories].sort((first, second) => first.createdAtMs - second.createdAtMs);
    return sorted
      .map((storyItem, storyIndex) => ({
        story: storyItem,
        entryNumber: storyIndex + 1,
      }))
      .reverse();
  }, [stories]);

  if (!user) {
    return (
      <div
        style={{ borderRadius: '1.5rem' }}
        className="bg-[#FFFFFF] border-2 border-[#E0F2FE] storybookShadow rounded-3xl p-12 text-center max-w-2xl mx-auto"
      >
        <h1 className="fontDisplay text-3xl font-bold text-[#0F172A]">
          Sign In to View Buddy Tracker &amp; Journal
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          Sign in with Google to ping your buddy, view their trail map, and read their stories.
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

  if (!buddy) {
    return (
      <div
        style={{ borderRadius: '1.5rem' }}
        className="bg-[#FFFFFF] border-2 border-[#E0F2FE] storybookShadow rounded-3xl p-12 text-center max-w-2xl mx-auto space-y-4"
      >
        <h1 className="fontDisplay text-2xl font-bold text-[#0F172A]">
          Buddy not found in your club
        </h1>
        <p className="text-sm text-[#475569]">
          This buddy may have been deleted or you haven&apos;t adopted it yet.
        </p>
        <Link
          href="/my-animals"
          style={{ borderRadius: '1rem', textDecoration: 'none' }}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] rounded-2xl meadowButtonShadow no-underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to All My Buddies</span>
        </Link>
      </div>
    );
  }

  const isReleased = buddy.status === 'released';
  const earnedBadgeCount = milestones.filter((item) => item.status === 'achieved').length;
  const selectedStoryPage: StoryUpdate | null =
    orderedStories.map((entry) => entry.story).find((item) => item.id === activeStoryId) ||
    orderedStories[0]?.story ||
    null;
  const entryDate = selectedStoryPage ? new Date(selectedStoryPage.createdAtMs) : new Date();
  const explorerTimeText = entryDate.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  const animalTimeInfo = getAnimalLocalTimeInfo(buddy.longitude, entryDate);

  const handleQuickPing = async () => {
    setQuickPinging(true);
    try {
      const response = await fetch('/api/wildlife/ping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commonName: buddy.commonName,
          animalType: buddy.animalType,
          currentLocation: buddy.currentLocation,
          latitude: buddy.latitude,
          longitude: buddy.longitude,
          vitalityScore: buddy.vitalityScore,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        await logTrackingStop(buddy.id, {
          locationName: data.locationName || buddy.currentLocation,
          latitude: Number(data.latitude ?? buddy.latitude),
          longitude: Number(data.longitude ?? buddy.longitude),
          weather: data.weather || 'Clear field weather',
          activity: data.activity || 'Active movement',
          observationNotes: data.observationNotes || '',
          vitalityScore: Number(data.vitalityScore ?? buddy.vitalityScore),
          activityScore: Number(data.activityScore ?? buddy.activityScore),
          foragingScore: Number(data.foragingScore ?? buddy.foragingScore),
          habitatScore: Number(data.habitatScore ?? buddy.habitatScore),
        });
      }
    } finally {
      setQuickPinging(false);
    }
  };

  const handleTriggerStory = async (promptTwist?: string) => {
    await generateStoryForAnimal(buddy.id, promptTwist);
    if (promptTwist?.trim()) {
      setCustomStoryPrompt('');
      setShowCustomPromptBox(false);
    }
    setActiveTab('journal');
    setJournalView('contents');
  };

  const handleSaveRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    await renameAnimal(buddy.id, editName.trim(), editNotes.trim());
    setEditingProfile(false);
  };

  const handleOpenStoryPage = (storyId: string) => {
    setActiveStoryId(storyId);
    setJournalView('page');
  };

  const handleStartFreshTrail = async () => {
    await resetAnimalTrail(buddy.id);
    setConfirmFreshTrail(false);
  };

  const handleCreateCustomGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customGoalTitle.trim()) return;
    setSavingCustomGoal(true);
    try {
      await addCustomMilestone(buddy.id, {
        title: customGoalTitle.trim(),
        description: customGoalDescription.trim() || 'Custom explorer goal.',
        category: 'Custom',
      });
      setCustomGoalTitle('');
      setCustomGoalDescription('');
      setShowCustomGoalForm(false);
    } finally {
      setSavingCustomGoal(false);
    }
  };

  const tabItems: Array<{
    key: BuddyTabKey;
    label: string;
    count?: number;
    icon: React.ReactNode;
  }> = [
    {
      key: 'map',
      label: 'Map & Logbook',
      count: logs.length,
      icon: <MapIcon className="w-4 h-4" aria-hidden="true" />,
    },
    {
      key: 'journal',
      label: 'Journal',
      count: stories.length,
      icon: <BookOpen className="w-4 h-4" aria-hidden="true" />,
    },
    {
      key: 'health',
      label: 'Health',
      icon: <HeartPulse className="w-4 h-4" aria-hidden="true" />,
    },
    {
      key: 'badges',
      label: 'Badges',
      count: earnedBadgeCount,
      icon: <Award className="w-4 h-4" aria-hidden="true" />,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/my-animals"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0369A1] hover:text-[#0C4A6E] no-underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to All My Buddies</span>
        </Link>
      </div>

      {/* Buddy Profile & Primary Actions */}
      <section
        style={{ borderRadius: '1.5rem' }}
        className="bg-[#FFFFFF] border-2 border-[#E0F2FE] storybookShadow rounded-3xl p-6"
      >
        <div className="flex flex-col sm:flex-row gap-6">
          <div className="w-full sm:w-44 aspect-[4/3] sm:aspect-square rounded-2xl overflow-hidden shrink-0 bg-[#F0F9FF] border-2 border-[#E0F2FE]">
            <WildlifePhoto
              src={buddy.photoUrl}
              category={buddy.animalType}
              alt={buddy.customName}
            />
          </div>

          <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[#0369A1]">
                <span>{buddy.animalType}</span>
                <span aria-hidden="true"> · </span>
                <span className="fontMonoTabular">Tag {buddy.tagCode}</span>
                <span aria-hidden="true"> · </span>
                <HealthStatusLabel status={buddy.healthStatus} />
                {isReleased && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="font-bold text-[#475569]">Returned to Wild Archive</span>
                  </>
                )}
              </p>

              {editingProfile ? (
                <form onSubmit={handleSaveRename} className="mt-2 space-y-2.5 max-w-md">
                  <input
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.CUSTOM_NAME_MAX}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3.5 py-2 text-base font-bold text-[#0F172A] bg-[#F0F9FF] border-2 border-[#BAE6FD] rounded-xl focus:outline-none focus:border-[#10B981]"
                  />
                  <textarea
                    rows={2}
                    maxLength={BLUEPRINT_LIMITS.NOTES_MAX}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Notes about your buddy…"
                    className="w-full px-3.5 py-2 text-xs text-[#334155] bg-[#F0F9FF] border-2 border-[#BAE6FD] rounded-xl focus:outline-none focus:border-[#10B981] resize-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      style={{ borderRadius: '0.75rem' }}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingProfile(false)}
                      style={{ borderRadius: '0.75rem' }}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-bold text-[#475569] hover:bg-[#F1F5F9] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="mt-1 flex items-center gap-2.5">
                    <h1 className="fontDisplay text-3xl sm:text-4xl font-bold text-[#0F172A] truncate">
                      {buddy.customName}
                    </h1>
                    {!isReleased && (
                      <button
                        type="button"
                        onClick={() => setEditingProfile(true)}
                        aria-label="Rename buddy or edit notes"
                        className="p-1.5 text-[#0284C7] hover:text-[#0C4A6E] hover:bg-[#F0F9FF] rounded-xl transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-[#334155]">
                    {buddy.commonName}{' '}
                    <span className="italic font-normal text-[#64748B]">
                      ({buddy.scientificName})
                    </span>
                  </p>
                  <p className="mt-1.5 fontMonoTabular text-xs text-[#64748B]">
                    Last seen at: {buddy.currentLocation} ·{' '}
                    {formatCoordinates(buddy.latitude, buddy.longitude)}
                  </p>
                  {buddy.notes && (
                    <p className="mt-2 text-xs text-[#475569] leading-relaxed max-w-2xl">
                      {buddy.notes}
                    </p>
                  )}
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t-2 border-[#F0F9FF]">
              {!isReleased && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleQuickPing()}
                    disabled={quickPinging}
                    style={{ borderRadius: '0.875rem' }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 meadowButtonShadow active:translate-y-0.5 transition-all whitespace-nowrap cursor-pointer"
                  >
                    <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{quickPinging ? 'Pinging tag…' : `Ping ${buddy.customName}!`}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleTriggerStory(customStoryPrompt)}
                    disabled={generatingStory}
                    style={{ borderRadius: '0.875rem' }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-[#451A03] bg-[#FCD34D] hover:bg-[#FBBF24] disabled:opacity-60 sunbeamButtonShadow active:translate-y-0.5 transition-all whitespace-nowrap cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{generatingStory ? 'Writing tale…' : 'Get AI Story Update!'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCustomPromptBox((prev) => !prev)}
                    style={{ borderRadius: '0.875rem' }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-[#0C4A6E] bg-[#F0F9FF] hover:bg-[#E0F2FE] border-2 border-[#BAE6FD] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{showCustomPromptBox ? 'Hide Story Idea' : 'Custom Story Idea'}</span>
                  </button>
                </>
              )}

              <div className="ml-auto flex items-center gap-1.5">
                {!isReleased && (
                  <button
                    type="button"
                    onClick={() => void releaseAnimal(buddy.id)}
                    title="Say goodbye and lock this journal"
                    style={{ borderRadius: '0.875rem' }}
                    className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-bold text-[#64748B] hover:text-[#1E293B] hover:bg-[#F1F5F9] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Archive</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => requestDeleteAnimal(buddy)}
                  title={`Delete ${buddy.customName}`}
                  style={{ borderRadius: '0.875rem' }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#BE123C] bg-[#FFF1F2] hover:bg-[#FFE4E6] border-2 border-[#FECDD3] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Delete {buddy.customName}</span>
                </button>
              </div>
            </div>

            {showCustomPromptBox && !isReleased && (
              <div
                style={{ borderRadius: '1rem' }}
                className="bg-[#FFFBEB] border-2 border-[#FDE68A] p-4 space-y-2.5"
              >
                <label
                  htmlFor="custom-story-prompt-input"
                  className="block text-xs font-extrabold text-[#78350F]"
                >
                  Add a custom idea or twist for {buddy.customName}&apos;s next story
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="custom-story-prompt-input"
                    type="text"
                    maxLength={180}
                    value={customStoryPrompt}
                    onChange={(e) => setCustomStoryPrompt(e.target.value)}
                    placeholder="e.g., spotting a snowy owl, finding a hidden berry bush, or curious about footprints…"
                    className="flex-1 px-3.5 py-2 text-xs font-semibold text-[#0F172A] bg-[#FFFFFF] border-2 border-[#FDE68A] rounded-xl focus:outline-none focus:border-[#F59E0B]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleTriggerStory(customStoryPrompt)}
                    disabled={generatingStory}
                    style={{ borderRadius: '0.875rem' }}
                    className="px-4 py-2 text-xs font-bold text-[#451A03] bg-[#FCD34D] hover:bg-[#FBBF24] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                  >
                    {generatingStory ? 'Writing…' : 'Create With Idea'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 pt-5 border-t-2 border-[#F0F9FF] grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-[#F0F9FF]/80 rounded-2xl p-3.5">
            <p className="text-xs font-bold text-[#075985]">Distance Traveled</p>
            <p className="mt-1 fontMonoTabular text-2xl font-bold text-[#0F172A]">
              {buddy.distanceKm.toFixed(1)}
              <span className="text-xs font-semibold text-[#64748B] ml-1">km</span>
            </p>
          </div>
          <div className="bg-[#ECFDF5]/80 rounded-2xl p-3.5">
            <p className="text-xs font-bold text-[#065F46]">Energy Score</p>
            <p className="mt-1 fontMonoTabular text-2xl font-bold text-[#0F172A]">
              {buddy.vitalityScore}
              <span className="text-xs font-semibold text-[#64748B] ml-1">/100</span>
            </p>
          </div>
          <div className="bg-[#FFFBEB]/90 rounded-2xl p-3.5">
            <p className="text-xs font-bold text-[#78350F]">Map Pings</p>
            <p className="mt-1 fontMonoTabular text-2xl font-bold text-[#0F172A]">
              {buddy.trackingCount}
            </p>
          </div>
          <div className="bg-[#F1F5F9]/90 rounded-2xl p-3.5">
            <p className="text-xs font-bold text-[#334155]">Stories / Badges</p>
            <p className="mt-1 fontMonoTabular text-2xl font-bold text-[#0F172A]">
              {buddy.storyCount}
              <span className="text-xs font-semibold text-[#94A3B8] mx-1">/</span>
              {earnedBadgeCount}
            </p>
          </div>
        </div>
      </section>

      {/* 4-Tab Workspace Navigation */}
      <div
        role="tablist"
        aria-label={`${buddy.customName}'s tracker sections`}
        style={{ borderRadius: '9999px' }}
        className="flex items-center gap-1.5 p-1.5 bg-[#E0F2FE]/80 overflow-x-auto"
      >
        {tabItems.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              role="tab"
              aria-selected={isActive}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              style={{ borderRadius: '9999px' }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#FFFFFF] text-[#166534] shadow-sm'
                  : 'text-[#334155] hover:text-[#0F172A]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  style={{ borderRadius: '9999px' }}
                  className={`px-2 py-0.5 fontMonoTabular text-[10px] font-extrabold ${
                    isActive ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#FFFFFF]/70 text-[#475569]'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loadingSubcollections ? (
        <div
          style={{ borderRadius: '1.5rem' }}
          className="bg-[#FFFFFF] border-2 border-[#E0F2FE] p-10 text-center text-xs font-semibold text-[#64748B]"
        >
          Loading {buddy.customName}&apos;s trail map and journal…
        </div>
      ) : (
        <>
          {/* Tab 1: Map & Logbook */}
          {activeTab === 'map' && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 space-y-3">
                <TelemetryRoutePlot logs={logs} animalName={buddy.customName} />
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <p className="text-xs text-[#64748B]">
                    Long trails can get busy—reset the trail view anytime to start fresh.
                  </p>
                  {!confirmFreshTrail ? (
                    <button
                      type="button"
                      onClick={() => setConfirmFreshTrail(true)}
                      style={{ borderRadius: '0.875rem' }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#334155] bg-[#FFFFFF] hover:bg-[#F8FAFC] border border-[#CBD5E1] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Start Fresh</span>
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-2 bg-[#FFFBEB] border border-[#FDE68A] px-3 py-1.5 rounded-xl text-xs">
                      <span className="font-bold text-[#78350F]">Clear current trail view?</span>
                      <button
                        type="button"
                        onClick={() => void handleStartFreshTrail()}
                        className="font-extrabold text-[#B45309] hover:underline cursor-pointer"
                      >
                        Yes, Start Fresh
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmFreshTrail(false)}
                        className="font-semibold text-[#64748B] hover:underline cursor-pointer"
                      >
                        Keep
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <aside
                style={{ borderRadius: '1.5rem' }}
                className="lg:col-span-4 bg-[#FFFFFF] border-2 border-[#E0F2FE] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setLogbookExpanded((prev) => !prev)}
                  className="w-full px-5 py-4 bg-[#F0F9FF]/70 hover:bg-[#F0F9FF] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
                >
                  <div>
                    <h2 className="fontDisplay text-base font-bold text-[#0F172A]">
                      Ping Logbook ({logs.length})
                    </h2>
                    <p className="text-[11px] text-[#64748B]">
                      {logbookExpanded ? 'Hide ping details' : 'Expand ping list'}
                    </p>
                  </div>
                  {logbookExpanded ? (
                    <ChevronUp className="w-4 h-4 text-[#0369A1] shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#0369A1] shrink-0" aria-hidden="true" />
                  )}
                </button>

                {logbookExpanded && (
                  <div className="divide-y divide-[#E0F2FE] max-h-[420px] overflow-y-auto">
                    {logs.length === 0 ? (
                      <p className="p-5 text-xs text-[#64748B]">No ping stops recorded yet.</p>
                    ) : (
                      logs.map((logItem) => (
                        <div key={logItem.id} className="p-4 space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#0F172A] truncate">
                              {logItem.locationName}
                            </span>
                            <span className="fontMonoTabular font-semibold text-[#15803D] shrink-0">
                              +{logItem.distanceDeltaKm.toFixed(1)} km
                            </span>
                          </div>
                          <p className="text-[#475569]">{logItem.activity}</p>
                          <p className="text-[11px] text-[#64748B]">
                            {logItem.weather} · {formatDateTime(logItem.createdAtMs)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </aside>
            </section>
          )}

          {/* Tab 2: Journal */}
          {activeTab === 'journal' && (
            <section
              style={{ borderRadius: '1.5rem' }}
              className="bg-[#FFFFFF] border-2 border-[#FDE68A] storybookShadow overflow-hidden"
            >
              <div className="px-6 py-4 bg-[#FFFBEB] border-b-2 border-[#FEF3C7] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="fontDisplay text-xl font-bold text-[#0F172A]">
                    {buddy.customName}&apos;s Storybook Journal
                  </h2>
                  <p className="text-xs text-[#475569]">
                    {journalView === 'closed' &&
                      `Open the journal (${orderedStories.length} ${
                        orderedStories.length === 1 ? 'entry' : 'entries'
                      }) to browse the table of contents.`}
                    {journalView === 'contents' &&
                      'Latest entries first — pick an entry title to read its page.'}
                    {journalView === 'page' && 'Reading single journal entry.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {journalView === 'page' && (
                    <button
                      type="button"
                      onClick={() => setJournalView('contents')}
                      style={{ borderRadius: '0.875rem' }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#78350F] bg-[#FFFFFF] hover:bg-[#FEF3C7] border border-[#FCD34D] transition-colors cursor-pointer"
                    >
                      <ListOrdered className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Table of Contents</span>
                    </button>
                  )}

                  {journalView !== 'closed' && (
                    <button
                      type="button"
                      onClick={() => setJournalView('closed')}
                      style={{ borderRadius: '0.875rem' }}
                      className="px-3 py-2 text-xs font-bold text-[#64748B] hover:text-[#1E293B] bg-[#FFFFFF] border border-[#E2E8F0] transition-colors cursor-pointer"
                    >
                      Close Journal
                    </button>
                  )}
                </div>
              </div>

              {journalView === 'closed' && (
                <div className="p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
                  <button
                    type="button"
                    onClick={() => setJournalView('contents')}
                    style={{ borderRadius: '1.25rem' }}
                    className="group flex items-center gap-5 text-left bg-[#FFFBEB] hover:bg-[#FEF3C7]/80 border-2 border-[#F59E0B] p-5 transition-all cursor-pointer"
                  >
                    <div className="relative shrink-0">
                      <Image
                        src={journalImage}
                        alt={`${buddy.customName}'s TrackTales journal`}
                        width={68}
                        height={84}
                        className="w-17 h-21 object-contain group-hover:scale-105 transition-transform drop-shadow-sm"
                      />
                      <span
                        style={{ borderRadius: '9999px' }}
                        className="absolute -top-1.5 -right-1.5 min-w-6 h-6 px-1.5 bg-[#B45309] text-[#FFFBEB] border-2 border-[#FFFBEB] fontMonoTabular text-[11px] font-bold inline-flex items-center justify-center shadow-sm"
                      >
                        {orderedStories.length}
                      </span>
                    </div>

                    <div>
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#B45309]">
                        Tap Journal to Open
                      </p>
                      <p className="fontDisplay text-xl font-bold text-[#0F172A]">
                        {buddy.customName}&apos;s Field Journal
                      </p>
                      <p className="text-xs text-[#475569] mt-0.5">
                        View latest-first entry titles &amp; flip to a page
                      </p>
                    </div>
                  </button>

                  {!isReleased && (
                    <button
                      type="button"
                      onClick={() => void handleTriggerStory(customStoryPrompt)}
                      disabled={generatingStory}
                      style={{ borderRadius: '0.875rem' }}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-[#451A03] bg-[#FCD34D] hover:bg-[#FBBF24] disabled:opacity-60 sunbeamButtonShadow whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{generatingStory ? 'Writing story…' : 'Write a New Story!'}</span>
                    </button>
                  )}
                </div>
              )}

              {journalView === 'contents' && (
                <div className="p-6 space-y-3">
                  {orderedStories.length === 0 ? (
                    <div className="text-center py-6 space-y-2">
                      <p className="fontDisplay text-base font-bold text-[#1E293B]">
                        No journal entries yet for {buddy.customName}!
                      </p>
                      <p className="text-xs text-[#475569]">
                        Tap &ldquo;Get AI Story Update!&rdquo; to write the first entry.
                      </p>
                    </div>
                  ) : (
                    <ol className="divide-y divide-[#FEF3C7] border border-[#FEF3C7] rounded-2xl overflow-y-auto max-h-[370px]">
                      {orderedStories.map(({ story: storyEntry, entryNumber }) => (
                        <li key={storyEntry.id}>
                          <button
                            type="button"
                            onClick={() => handleOpenStoryPage(storyEntry.id)}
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
              )}

              {journalView === 'page' && selectedStoryPage && (
                <article className="p-6 sm:p-8 space-y-4">
                  <p className="text-xs font-bold text-[#92400E] fontMonoTabular">
                    {formatShortDate(selectedStoryPage.createdAtMs)} ·{' '}
                    {selectedStoryPage.locationSnapshot}
                    <span className="text-[#B45309]">
                      {' '}· Animal time: {animalTimeInfo.localTimeLabel} ({animalTimeInfo.timeOfDayLabel})
                      {' '}· Your time: {explorerTimeText}
                    </span>
                  </p>
                  <h3 className="fontDisplay text-2xl sm:text-3xl font-bold text-[#0F172A]">
                    {selectedStoryPage.title}
                  </h3>
                  <p className="text-sm font-bold text-[#166534]">
                    {selectedStoryPage.chapterSummary}
                  </p>
                  <div className="text-[15px] text-[#334155] leading-relaxed space-y-3 max-w-3xl whitespace-pre-line">
                    {selectedStoryPage.narrative}
                  </div>
                  <div className="pt-3 border-t border-[#FEF3C7] text-xs text-[#334155] bg-[#FFFBEB]/70 rounded-xl p-3.5">
                    <span className="font-extrabold text-[#78350F]">Fun Nature Fact: </span>
                    {selectedStoryPage.behaviorInsight}
                  </div>
                </article>
              )}
            </section>
          )}

          {/* Tab 3: Health */}
          {activeTab === 'health' && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div
                style={{ borderRadius: '1.5rem' }}
                className="lg:col-span-5 bg-[#FFFFFF] border-2 border-[#E0F2FE] p-6 space-y-5"
              >
                <div className="pb-4 border-b-2 border-[#F0F9FF]">
                  <h2 className="fontDisplay text-xl font-bold text-[#0F172A]">
                    {buddy.customName}&apos;s Health Meters
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {buddy.commonName} · <HealthStatusLabel status={buddy.healthStatus} />
                  </p>
                </div>

                <div className="space-y-4">
                  {[
                    {
                      label: 'Energy & Vitality',
                      score: buddy.vitalityScore,
                      barColor: 'bg-[#10B981]',
                      note: 'How strong and rested your buddy feels',
                    },
                    {
                      label: 'Playful Activity',
                      score: buddy.activityScore,
                      barColor: 'bg-[#0EA5E9]',
                      note: 'How much they have been exploring and moving',
                    },
                    {
                      label: 'Snack Finding',
                      score: buddy.foragingScore,
                      barColor: 'bg-[#F59E0B]',
                      note: 'Finding tasty wild food and fresh water',
                    },
                    {
                      label: 'Happy Habitat',
                      score: buddy.habitatScore,
                      barColor: 'bg-[#0D9488]',
                      note: 'Cozy shelter and safe weather conditions',
                    },
                  ].map((stat) => (
                    <div key={stat.label}>
                      <div className="flex items-baseline justify-between text-xs mb-1.5">
                        <span className="font-bold text-[#1E293B]">{stat.label}</span>
                        <span className="fontMonoTabular font-bold text-[#0F172A]">
                          {stat.score}/100
                        </span>
                      </div>
                      <div className="h-3 bg-[#F0F9FF] rounded-full overflow-hidden border border-[#E0F2FE]">
                        <div
                          className={`h-full ${stat.barColor} rounded-full transition-all duration-300`}
                          style={{ width: `${stat.score}%` }}
                        />
                      </div>
                      <p className="mt-1 text-[11px] text-[#64748B]">{stat.note}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{ borderRadius: '1.5rem' }}
                className="lg:col-span-7 bg-[#FFFFFF] border-2 border-[#E0F2FE] p-6 flex flex-col justify-between"
              >
                <div className="mb-4">
                  <h2 className="fontDisplay text-xl font-bold text-[#0F172A]">
                    {buddy.customName}&apos;s Health Journey
                  </h2>
                  <p className="text-xs text-[#475569]">
                    Tap any dot to see Energy, Playfulness, and Snack Finding from each map ping!
                  </p>
                </div>
                <HealthTrendChart logs={logs} />
              </div>
            </section>
          )}

          {/* Tab 4: Badges */}
          {activeTab === 'badges' && (
            <section
              style={{ borderRadius: '1.5rem' }}
              className="bg-[#FFFFFF] border-2 border-[#FDE68A] storybookShadow overflow-hidden"
            >
              <div className="px-6 py-4 bg-[#FFFBEB] border-b-2 border-[#FEF3C7] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="fontDisplay text-xl font-bold text-[#0F172A]">
                    {buddy.customName}&apos;s Explorer Badges
                  </h2>
                  <p className="text-xs font-semibold text-[#78350F]">
                    {earnedBadgeCount} of {milestones.length} badges unlocked
                  </p>
                </div>
                {!isReleased && (
                <button
                  type="button"
                  onClick={() => setShowCustomGoalForm((prev) => !prev)}
                  style={{ borderRadius: '0.875rem' }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] cursor-pointer"
                >
                  <span>{showCustomGoalForm ? 'Hide Goal Form' : '+ Add Custom Goal'}</span>
                </button>
              )}
              </div>

              {showCustomGoalForm && !isReleased && (
                <form
                  onSubmit={handleCreateCustomGoal}
                  className="p-5 bg-[#F0F9FF]/70 border-b-2 border-[#E0F2FE] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                >
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="custom-goal-title"
                      className="block text-xs font-bold text-[#334155] mb-1"
                    >
                      Badge Title
                    </label>
                    <input
                      id="custom-goal-title"
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.MILESTONE_TITLE_MAX}
                      value={customGoalTitle}
                      onChange={(e) => setCustomGoalTitle(e.target.value)}
                      placeholder="e.g., Leaf Climber"
                      className="w-full px-3.5 py-2 text-xs font-semibold text-[#0F172A] bg-[#FFFFFF] border-2 border-[#E0F2FE] rounded-xl focus:outline-none focus:border-[#10B981]"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="custom-goal-description"
                      className="block text-xs font-bold text-[#334155] mb-1"
                    >
                      How to Earn It
                    </label>
                    <input
                      id="custom-goal-description"
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.MILESTONE_DESC_MAX}
                      value={customGoalDescription}
                      onChange={(e) => setCustomGoalDescription(e.target.value)}
                      placeholder="What fun adventure unlocks this badge?"
                      className="w-full px-3.5 py-2 text-xs font-semibold text-[#0F172A] bg-[#FFFFFF] border-2 border-[#E0F2FE] rounded-xl focus:outline-none focus:border-[#10B981]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={savingCustomGoal}
                      style={{ borderRadius: '0.875rem' }}
                      className="w-full py-2 px-4 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 meadowButtonShadow cursor-pointer"
                    >
                      {savingCustomGoal ? 'Saving…' : 'Save Goal'}
                    </button>
                  </div>
                </form>
              )}
              
              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {milestones.map((milestone) => {
                  const achieved = milestone.status === 'achieved';
                  const badgeSrc = resolveBadgeImage(milestone.title, milestone.category);

                  return (
                    <div
                      key={milestone.id}
                      style={{ borderRadius: '1.25rem' }}
                      className={`p-5 border-2 flex flex-col items-center text-center gap-3 transition-all ${
                        achieved
                          ? 'bg-[#FFFBEB] border-[#FCD34D] shadow-sm'
                          : 'bg-[#F8FAFC] border-dashed border-[#CBD5E1]'
                      }`}
                    >
                      <div
                        style={{ borderRadius: '9999px' }}
                        className={`w-24 h-24 p-2 flex items-center justify-center ${
                          achieved ? 'bg-[#FFFFFF] border-2 border-[#F59E0B]' : 'bg-[#F1F5F9]'
                        }`}
                      >
                        <Image
                          src={badgeSrc}
                          alt={milestone.title}
                          width={78}
                          height={78}
                          className={`w-20 h-20 object-contain transition-all ${
                            achieved ? 'grayscale-0 opacity-100' : 'grayscale opacity-45'
                          }`}
                        />
                      </div>

                      <div className="space-y-1 flex-1">
                        <p className="text-[11px] font-bold text-[#0369A1]">{milestone.category}</p>
                        <h3 className="fontDisplay text-base font-bold text-[#0F172A]">
                          {milestone.title}
                        </h3>
                        <p className="text-xs text-[#475569]">{milestone.description}</p>
                      </div>

                      {achieved ? (
                        <span
                          style={{ borderRadius: '9999px' }}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-[#ECFDF5] text-[#15803D] border border-[#A7F3D0] text-[11px] font-bold"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Earned {milestone.achievedAt || ''}</span>
                        </span>
                      ) : (
                        <div className="w-full space-y-2.5">
                          <div className="h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#FBBF24] rounded-full transition-all"
                              style={{ width: `${milestone.progressPct}%` }}
                            />
                          </div>
                          {!isReleased && (
                            <button
                              type="button"
                              onClick={() => void markMilestoneEarned(buddy.id, milestone.id)}
                              style={{ borderRadius: '9999px' }}
                              className="px-4 py-1.5 text-xs font-bold text-[#064E3B] bg-[#ECFDF5] border border-[#A7F3D0] hover:bg-[#D1FAE5] cursor-pointer"
                            >
                              Mark Earned
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}