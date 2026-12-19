import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AdoptedAnimal,
  AnimalCategory,
  BLUEPRINT_LIMITS,
  clampLatitude,
  clampLongitude,
  clampScore,
  deriveHealthStatus,
  Milestone,
  MilestoneCategory,
  sanitizeString,
  sanitizeTagCode,
  StoryUpdate,
  TrackingLog,
  WildlifeCandidate,
} from '../types';
import { getFallbackPhoto, haversineDistanceKm } from '../utils/wildlifeHelpers';

function generateCleanId(prefix: string): string {
  const randomSuffix = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${randomSuffix}`;
}

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number') return value;
  return Date.now();
}

function randomInitialScore(minScore: number, maxScore: number): number {
  return clampScore(minScore + Math.random() * (maxScore - minScore));
}

const GENERIC_LOCATION_NAMES = new Set([
  'united states',
  'canada',
  'usa',
  'us',
  'north america',
  'wild habitat',
  'wild sanctuary',
]);

function isGenericLocation(locationName: string | undefined | null): boolean {
  const cleaned = String(locationName ?? '').trim().toLowerCase();
  return !cleaned || GENERIC_LOCATION_NAMES.has(cleaned);
}

function mapAdoptionDocument(docId: string, data: Record<string, any>): AdoptedAnimal {
  const vitalityScore = Number(data.vitalityScore ?? 80);
  const foragingScore = Number(data.foragingScore ?? 80);
  const habitatScore = Number(data.habitatScore ?? 82);
  return {
    id: docId,
    ownerId: data.ownerId,
    customName: data.customName,
    tagCode: data.tagCode,
    commonName: data.commonName,
    scientificName: data.scientificName,
    animalType: data.animalType as AnimalCategory,
    conservationStatus: data.conservationStatus || 'Monitored Wild',
    observedOn: data.observedOn || '',
    photoUrl: data.photoUrl,
    sourceId: data.sourceId,
    originLocation: data.originLocation,
    currentLocation: data.currentLocation,
    latitude: Number(data.latitude || 0),
    longitude: Number(data.longitude || 0),
    distanceKm: Number(data.distanceKm || 0),
    healthStatus: data.healthStatus || deriveHealthStatus(vitalityScore, foragingScore, habitatScore),
    vitalityScore,
    activityScore: Number(data.activityScore ?? 78),
    foragingScore,
    habitatScore,
    trackingCount: Number(data.trackingCount || 0),
    storyCount: Number(data.storyCount || 0),
    milestoneCount: Number(data.milestoneCount || 0),
    notes: data.notes || '',
    status: data.status || 'active',
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

// Fetch a single adopted buddy by its adoption ID
export async function ensureUserProfile(uid: string, displayName: string): Promise<void> {
  const profilePath = `users/${uid}`;
  try {
    const profileRef = doc(db, 'users', uid);
    const snapshot = await getDoc(profileRef);
    const safeName = sanitizeString(
      displayName,
      BLUEPRINT_LIMITS.DISPLAY_NAME_MAX,
      'Junior Explorer'
    );
    if (!snapshot.exists()) {
      await setDoc(profileRef, {
        uid,
        displayName: safeName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (snapshot.data()?.displayName !== safeName) {
      await updateDoc(profileRef, {
        displayName: safeName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

// Fetch all adopted buddies for a given user ID, returning an array of AdoptedAnimal objects sorted by last updated timestamp.
export async function fetchAdoptedAnimals(uid: string): Promise<AdoptedAnimal[]> {
  const adoptionsPath = `users/${uid}/adoptions`;
  try {
    const adoptionQuery = query(
      collection(db, adoptionsPath),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snapshot = await getDocs(adoptionQuery);
    return snapshot.docs
      .map((docItem) => mapAdoptionDocument(docItem.id, docItem.data()))
      .sort((first, second) => second.updatedAtMs - first.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, adoptionsPath);
  }
}

// Fetch a single adopted buddy by its adoption ID
export async function syncExplorerBadges(
  userId: string,
  adoptionId: string,
  options: {
    safeLocation: string;
    safeTag: string;
    initialVitality: number;
    conservationStatus: string;
  }
): Promise<Milestone[]> {
  const milestonesPath = `users/${userId}/adoptions/${adoptionId}/milestones`;
  const milestonesRef = collection(db, milestonesPath);
  const existingSnapshot = await getDocs(
    query(milestonesRef, where('ownerId', '==', userId), limit(50))
  );

  const existingRecords: Milestone[] = existingSnapshot.docs.map((snapshotDoc) => {
    const data = snapshotDoc.data();
    return {
      id: snapshotDoc.id,
      ownerId: data.ownerId,
      adoptionId: data.adoptionId,
      title: String(data.title || ''),
      description: String(data.description || ''),
      category: (data.category || 'Custom') as MilestoneCategory,
      status: data.status === 'achieved' ? 'achieved' : 'in_progress',
      progressPct: Number(data.progressPct ?? 0),
      achievedAt: typeof data.achievedAt === 'string' ? data.achievedAt : '',
      createdAtMs: toMillis(data.createdAt),
      updatedAtMs: toMillis(data.updatedAt),
    };
  });

  const existingTitles = new Set(
    existingRecords.map((record) => record.title.trim().toLowerCase())
  );

  const catalog = buildExplorerBadgeCatalog(options);
  const missingEntries = catalog.filter(
    (entry) => !existingTitles.has(entry.title.trim().toLowerCase())
  );

  if (missingEntries.length === 0) {
    return existingRecords.sort((first, second) => first.createdAtMs - second.createdAtMs);
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const createdRecords: Milestone[] = [];

  for (const entry of missingEntries) {
    const milestoneId = generateCleanId('ms');
    const milestoneDocRef = doc(db, `${milestonesPath}/${milestoneId}`);
    const status = entry.defaultStatus === 'achieved' ? 'achieved' : 'in_progress';
    const progressPct = status === 'achieved' ? 100 : Number(entry.defaultProgressPct ?? 0);
    const achievedAt = status === 'achieved' ? todayIso : '';

    await setDoc(milestoneDocRef, {
      ownerId: userId,
      adoptionId,
      title: sanitizeString(entry.title, BLUEPRINT_LIMITS.MILESTONE_TITLE_MAX),
      description: sanitizeString(entry.description, BLUEPRINT_LIMITS.MILESTONE_DESC_MAX),
      category: entry.category,
      status,
      progressPct,
      achievedAt,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    createdRecords.push({
      id: milestoneId,
      ownerId: userId,
      adoptionId,
      title: entry.title,
      description: entry.description,
      category: entry.category,
      status,
      progressPct,
      achievedAt,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    });
  }

  return [...existingRecords, ...createdRecords].sort(
    (first, second) => first.createdAtMs - second.createdAtMs
  );
}

// Build a catalog of milestone badges for a newly adopted buddy, based on its initial stats and conservation status
export interface BadgeCatalogEntry {
  title: string;
  description: string;
  category: MilestoneCategory;
  defaultStatus?: 'achieved' | 'in_progress';
  defaultProgressPct?: number;
}

// Create an adopted buddy, baseline tracking log, and starter explorer badges
export function buildExplorerBadgeCatalog(params: {
  safeLocation: string;
  safeTag: string;
  initialVitality: number;
  conservationStatus: string;
}): BadgeCatalogEntry[] {
  const { safeLocation, safeTag, initialVitality, conservationStatus } = params;
  const statusLower = conservationStatus.toLowerCase();
  const isProtected =
    statusLower.includes('endangered') ||
    statusLower.includes('threatened') ||
    statusLower.includes('vulnerable') ||
    statusLower.includes('imperiled');

  return [
    {
      title: 'Ping Tag Activated',
      description: `First sighting verified in ${safeLocation} under tag ${safeTag}.`,
      category: 'Habitat',
      defaultStatus: 'achieved',
      defaultProgressPct: 100,
    },
    {
      title: '25 km Explorer Trail',
      description: 'Travel 25 km across logged adventure pings.',
      category: 'Migration',
    },
    {
      title: 'Trail Blazer 50 km',
      description: 'Travel 50 km across logged adventure pings.',
      category: 'Migration',
    },
    {
      title: 'Trail Blazer 100 km',
      description: 'Travel 100 km across logged adventure pings.',
      category: 'Migration',
    },
    {
      title: 'Super Healthy Streak',
      description: 'Record 3 check-ins with energy score at or above 85.',
      category: 'Health',
      defaultProgressPct: initialVitality >= 85 ? 33 : 0,
    },
    {
      title: 'Snack Detective',
      description: 'Record a check-in with Snack Finding at 90 or higher.',
      category: 'Health',
    },
    {
      title: 'Weather Watcher',
      description: 'Log pings in 3 different weather conditions.',
      category: 'Habitat',
    },
    {
      title: 'Globe Trotter',
      description: 'Visit or log pings in 3 different locations.',
      category: 'Migration',
    },
    {
      title: 'Dawn Explorer',
      description: 'Log a ping or story during early morning hours.',
      category: 'Habitat',
    },
    {
      title: 'Night Owl',
      description: 'Log a ping or story in the evening or at night.',
      category: 'Habitat',
    },
    {
      title: 'First Storybook Tale',
      description: 'Generate an AI story update with a nature fun fact from live pings.',
      category: 'Journal',
    },
    {
      title: 'Storyteller Spark',
      description: 'Use a custom story idea to inspire a buddy tale.',
      category: 'Journal',
    },
    {
      title: 'Chatterbox',
      description: 'Collect 5 storybook tales for this buddy.',
      category: 'Journal',
    },
    {
      title: 'Habitat Hero',
      description: 'Adopt or care for a protected or monitored species.',
      category: 'Habitat',
      defaultStatus: isProtected ? 'achieved' : 'in_progress',
      defaultProgressPct: isProtected ? 100 : 0,
    },
    {
      title: 'Best Buddy',
      description: 'Customize your buddy name and save personal notes.',
      category: 'Custom',
    },
    {
      title: 'Special Milestone',
      description: 'Complete a custom explorer goal or club celebration.',
      category: 'Custom',
    },
  ];
}

// Create an adopted buddy, baseline tracking log, and starter explorer badges
export async function adoptWildAnimal(params: {
  uid: string;
  candidate: WildlifeCandidate;
  customName: string;
  tagCode: string;
  notes: string;
}): Promise<AdoptedAnimal> {
  const { uid, candidate, customName, tagCode, notes } = params;
  const adoptionId = generateCleanId('adopt');
  const adoptionPath = `users/${uid}/adoptions/${adoptionId}`;

  const safeCustomName = sanitizeString(
    customName,
    BLUEPRINT_LIMITS.CUSTOM_NAME_MAX,
    candidate.commonName
  );
  const safeTag = sanitizeTagCode(tagCode);
  const safeCommon = sanitizeString(
    candidate.commonName,
    BLUEPRINT_LIMITS.COMMON_NAME_MAX,
    'Wild Specimen'
  );
  const safeScientific = sanitizeString(
    candidate.scientificName,
    BLUEPRINT_LIMITS.SCIENTIFIC_NAME_MAX,
    'Species indeterminata'
  );
  const safeConservation = sanitizeString(
    candidate.conservationStatus,
    60,
    'Monitored Wild'
  );
  const safeObservedOn = sanitizeString(candidate.observedOn, 30, '');
  const safeLocation = sanitizeString(
    candidate.locationName,
    BLUEPRINT_LIMITS.LOCATION_MAX,
    'Wild Sanctuary'
  );
  const safePhoto = sanitizeString(
    candidate.photoUrl || getFallbackPhoto(candidate.animalType),
    BLUEPRINT_LIMITS.PHOTO_URL_MAX,
    getFallbackPhoto(candidate.animalType)
  );
  const safeSourceId = sanitizeString(candidate.sourceId, BLUEPRINT_LIMITS.SOURCE_ID_MAX, adoptionId);
  const safeNotes = sanitizeString(notes, BLUEPRINT_LIMITS.NOTES_MAX, '');
  const latitude = clampLatitude(candidate.latitude);
  const longitude = clampLongitude(candidate.longitude);

  const initialVitality = randomInitialScore(54, 95);
  const initialActivity = randomInitialScore(58, 94);
  const initialForaging = randomInitialScore(56, 94);
  const initialHabitat = randomInitialScore(60, 96);
  const initialHealthStatus = deriveHealthStatus(
    initialVitality,
    initialForaging,
    initialHabitat
  );

  try {
    await setDoc(doc(db, adoptionPath), {
      ownerId: uid,
      customName: safeCustomName,
      tagCode: safeTag,
      commonName: safeCommon,
      scientificName: safeScientific,
      animalType: candidate.animalType,
      conservationStatus: safeConservation,
      observedOn: safeObservedOn,
      photoUrl: safePhoto,
      sourceId: safeSourceId,
      originLocation: safeLocation,
      currentLocation: safeLocation,
      latitude,
      longitude,
      distanceKm: 0,
      healthStatus: initialHealthStatus,
      vitalityScore: initialVitality,
      activityScore: initialActivity,
      foragingScore: initialForaging,
      habitatScore: initialHabitat,
      trackingCount: 1,
      storyCount: 0,
      milestoneCount: 1,
      notes: safeNotes,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, adoptionPath);
  }

  const logId = generateCleanId('log');
  const logPath = `${adoptionPath}/trackingLogs/${logId}`;
  try {
    await setDoc(doc(db, logPath), {
      ownerId: uid,
      adoptionId,
      locationName: safeLocation,
      latitude,
      longitude,
      distanceDeltaKm: 0,
      weather: 'Field intake · Clear visibility',
      activity: 'Initial sighting & ping tag check',
      observationNotes:
        safeNotes ||
        `Verified wild sighting of ${safeCommon} (${safeScientific}). Registered under TrackTales tag ${safeTag}.`,
      vitalityScore: initialVitality,
      activityScore: initialActivity,
      foragingScore: initialForaging,
      habitatScore: initialHabitat,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, logPath);
  }

  const starterMilestones: Array<{
    title: string;
    description: string;
    category: MilestoneCategory;
    status: 'achieved' | 'in_progress';
    progressPct: number;
    achievedAt: string;
  }> = [
    {
      title: 'Ping Tag Activated',
      description: `First sighting verified in ${safeLocation} under tag ${safeTag}.`,
      category: 'Habitat',
      status: 'achieved',
      progressPct: 100,
      achievedAt: new Date().toISOString().slice(0, 10),
    },
    {
      title: '25 km Explorer Trail',
      description: 'Travel 25 km across logged adventure pings.',
      category: 'Migration',
      status: 'in_progress',
      progressPct: 0,
      achievedAt: '',
    },
    {
      title: 'Super Healthy Streak',
      description: 'Record 3 check-ins with energy score at or above 85.',
      category: 'Health',
      status: 'in_progress',
      progressPct: initialVitality >= 85 ? 33 : 0,
      achievedAt: '',
    },
    {
      title: 'First Storybook Tale',
      description: 'Generate an AI story update with a nature fun fact from live pings.',
      category: 'Journal',
      status: 'in_progress',
      progressPct: 0,
      achievedAt: '',
    },
  ];

  for (const milestoneItem of starterMilestones) {
    const milestoneId = generateCleanId('ms');
    const milestonePath = `${adoptionPath}/milestones/${milestoneId}`;
    try {
      await setDoc(doc(db, milestonePath), {
        ownerId: uid,
        adoptionId,
        title: sanitizeString(milestoneItem.title, BLUEPRINT_LIMITS.MILESTONE_TITLE_MAX),
        description: sanitizeString(
          milestoneItem.description,
          BLUEPRINT_LIMITS.MILESTONE_DESC_MAX
        ),
        category: milestoneItem.category,
        status: milestoneItem.status,
        progressPct: milestoneItem.progressPct,
        achievedAt: milestoneItem.achievedAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, milestonePath);
    }
  }

  return {
    id: adoptionId,
    ownerId: uid,
    customName: safeCustomName,
    tagCode: safeTag,
    commonName: safeCommon,
    scientificName: safeScientific,
    animalType: candidate.animalType,
    conservationStatus: safeConservation,
    observedOn: safeObservedOn,
    photoUrl: safePhoto,
    sourceId: safeSourceId,
    originLocation: safeLocation,
    currentLocation: safeLocation,
    latitude,
    longitude,
    distanceKm: 0,
    healthStatus: initialHealthStatus,
    vitalityScore: initialVitality,
    activityScore: initialActivity,
    foragingScore: initialForaging,
    habitatScore: initialHabitat,
    trackingCount: 1,
    storyCount: 0,
    milestoneCount: 1,
    notes: safeNotes,
    status: 'active',
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
}

// Update the custom name and notes for an adopted buddy
export async function renameAdoptedAnimal(
  uid: string,
  adoptionId: string,
  customName: string,
  notes: string
): Promise<void> {
  const adoptionPath = `users/${uid}/adoptions/${adoptionId}`;
  try {
    await updateDoc(doc(db, adoptionPath), {
      customName: sanitizeString(customName, BLUEPRINT_LIMITS.CUSTOM_NAME_MAX, 'Unnamed'),
      notes: sanitizeString(notes, BLUEPRINT_LIMITS.NOTES_MAX, ''),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, adoptionPath);
  }
}

// Release an adopted buddy, marking its status as "released" without deleting its record or associated logs and stories
export async function releaseAdoptedAnimal(uid: string, adoptionId: string): Promise<void> {
  const adoptionPath = `users/${uid}/adoptions/${adoptionId}`;
  try {
    await updateDoc(doc(db, adoptionPath), {
      status: 'released',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, adoptionPath);
  }
}

// Delete an adopted buddy along with all nested trackingLogs, stories, and milestones
export async function removeAdoptedAnimal(uid: string, adoptionId: string): Promise<void> {
  const basePath = `users/${uid}/adoptions/${adoptionId}`;
  const subcollections = ['trackingLogs', 'stories', 'milestones'] as const;

  for (const subcollectionName of subcollections) {
    const subPath = `${basePath}/${subcollectionName}`;
    try {
      const snapshot = await getDocs(
        query(collection(db, subPath), where('ownerId', '==', uid), limit(100))
      );
      await Promise.all(snapshot.docs.map((docItem) => deleteDoc(docItem.ref)));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, subPath);
    }
  }

  try {
    await deleteDoc(doc(db, basePath));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, basePath);
  }
}

// Delete existing trail logs for a buddy and reset distance/trackingCount to a single fresh baseline stop
export async function resetTrailLogs(uid: string, animal: AdoptedAnimal): Promise<TrackingLog> {
  const basePath = `users/${uid}/adoptions/${animal.id}`;
  const logsPath = `${basePath}/trackingLogs`;

  try {
    const snapshot = await getDocs(
      query(collection(db, logsPath), where('ownerId', '==', uid), limit(100))
    );
    await Promise.all(snapshot.docs.map((docItem) => deleteDoc(docItem.ref)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, logsPath);
  }

  const safeLocation = sanitizeString(
    isGenericLocation(animal.currentLocation) ? animal.originLocation : animal.currentLocation,
    BLUEPRINT_LIMITS.LOCATION_MAX,
    animal.originLocation || 'Wild Sanctuary'
  );
  const latitude = clampLatitude(animal.latitude);
  const longitude = clampLongitude(animal.longitude);
  const logId = generateCleanId('log');
  const freshLogPath = `${logsPath}/${logId}`;

  try {
    await setDoc(doc(db, freshLogPath), {
      ownerId: uid,
      adoptionId: animal.id,
      locationName: safeLocation,
      latitude,
      longitude,
      distanceDeltaKm: 0,
      weather: 'Fresh trail start',
      activity: 'Trail reset · ready for new pings',
      observationNotes: `Started a fresh trail for ${animal.customName} at ${safeLocation}.`,
      vitalityScore: animal.vitalityScore,
      activityScore: animal.activityScore,
      foragingScore: animal.foragingScore,
      habitatScore: animal.habitatScore,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, freshLogPath);
  }

  try {
    await updateDoc(doc(db, basePath), {
      currentLocation: safeLocation,
      distanceKm: 0,
      trackingCount: 1,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, basePath);
  }

  return {
    id: logId,
    ownerId: uid,
    adoptionId: animal.id,
    locationName: safeLocation,
    latitude,
    longitude,
    distanceDeltaKm: 0,
    weather: 'Fresh trail start',
    activity: 'Trail reset · ready for new pings',
    observationNotes: `Started a fresh trail for ${animal.customName} at ${safeLocation}.`,
    vitalityScore: animal.vitalityScore,
    activityScore: animal.activityScore,
    foragingScore: animal.foragingScore,
    habitatScore: animal.habitatScore,
    createdAtMs: Date.now(),
  };
}

// Fetch all subcollections (trackingLogs, stories, milestones) for a given adopted buddy, returning structured arrays of each type.
export async function fetchAnimalSubcollections(uid: string, adoptionId: string): Promise<{
  logs: TrackingLog[];
  stories: StoryUpdate[];
  milestones: Milestone[];
}> {
  const basePath = `users/${uid}/adoptions/${adoptionId}`;

  const [logsSnap, storiesSnap, milestonesSnap] = await Promise.all([
    getDocs(
      query(collection(db, `${basePath}/trackingLogs`), where('ownerId', '==', uid), limit(40))
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, `${basePath}/trackingLogs`)),
    getDocs(
      query(collection(db, `${basePath}/stories`), where('ownerId', '==', uid), limit(30))
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, `${basePath}/stories`)),
    getDocs(
      query(collection(db, `${basePath}/milestones`), where('ownerId', '==', uid), limit(30))
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, `${basePath}/milestones`)),
  ]);

  const logs: TrackingLog[] = logsSnap.docs
    .map((docItem) => {
      const data = docItem.data();
      return {
        id: docItem.id,
        ownerId: data.ownerId,
        adoptionId: data.adoptionId,
        locationName: data.locationName,
        latitude: Number(data.latitude),
        longitude: Number(data.longitude),
        distanceDeltaKm: Number(data.distanceDeltaKm || 0),
        weather: data.weather,
        activity: data.activity,
        observationNotes: data.observationNotes || '',
        vitalityScore: Number(data.vitalityScore),
        activityScore: Number(data.activityScore),
        foragingScore: Number(data.foragingScore),
        habitatScore: Number(data.habitatScore),
        createdAtMs: toMillis(data.createdAt),
      };
    })
    .sort((first, second) => second.createdAtMs - first.createdAtMs);

  const stories: StoryUpdate[] = storiesSnap.docs
    .map((docItem) => {
      const data = docItem.data();
      return {
        id: docItem.id,
        ownerId: data.ownerId,
        adoptionId: data.adoptionId,
        trackingLogId: data.trackingLogId || '',
        title: data.title,
        chapterSummary: data.chapterSummary,
        narrative: data.narrative,
        behaviorInsight: data.behaviorInsight,
        locationSnapshot: data.locationSnapshot,
        createdAtMs: toMillis(data.createdAt),
      };
    })
    .sort((first, second) => second.createdAtMs - first.createdAtMs);

  const milestones: Milestone[] = milestonesSnap.docs
    .map((docItem) => {
      const data = docItem.data();
      return {
        id: docItem.id,
        ownerId: data.ownerId,
        adoptionId: data.adoptionId,
        title: data.title,
        description: data.description,
        category: data.category as MilestoneCategory,
        status: data.status,
        progressPct: Number(data.progressPct || 0),
        achievedAt: data.achievedAt || '',
        createdAtMs: toMillis(data.createdAt),
        updatedAtMs: toMillis(data.updatedAt),
      };
    })
    .sort((first, second) => first.createdAtMs - second.createdAtMs);

  return { logs, stories, milestones };
}

// Record a new tracking log for an adopted buddy, updating its distance, health scores, and any newly achieved milestones.
export async function recordTrackingUpdate(params: {
  uid: string;
  animal: AdoptedAnimal;
  existingMilestones: Milestone[];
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
}): Promise<{ log: TrackingLog; updatedDistanceKm: number; newlyAchievedCount: number }> {
  const { uid, animal, existingMilestones } = params;
  const latitude = clampLatitude(params.latitude);
  const longitude = clampLongitude(params.longitude);
  const distanceDeltaKm = haversineDistanceKm(
    animal.latitude,
    animal.longitude,
    latitude,
    longitude
  );
  const totalDistanceKm = Number((animal.distanceKm + distanceDeltaKm).toFixed(2));

  const vitality = clampScore(params.vitalityScore);
  const activityScore = clampScore(params.activityScore);
  const foraging = clampScore(params.foragingScore);
  const habitat = clampScore(params.habitatScore);
  const nextHealth = deriveHealthStatus(vitality, foraging, habitat);

  const fallbackSpecificLocation = isGenericLocation(animal.currentLocation)
    ? animal.originLocation
    : animal.currentLocation;

  const safeLocation = sanitizeString(
    isGenericLocation(params.locationName) ? fallbackSpecificLocation : params.locationName,
    BLUEPRINT_LIMITS.LOCATION_MAX,
    fallbackSpecificLocation || 'Wild Sanctuary'
  );
  const safeWeather = sanitizeString(
    params.weather,
    BLUEPRINT_LIMITS.WEATHER_MAX,
    'Clear field conditions'
  );
  const safeActivity = sanitizeString(
    params.activity,
    BLUEPRINT_LIMITS.ACTIVITY_MAX,
    'Active movement'
  );
  const safeNotes = sanitizeString(
    params.observationNotes,
    BLUEPRINT_LIMITS.OBSERVATION_NOTES_MAX,
    ''
  );

  const logId = generateCleanId('log');
  const basePath = `users/${uid}/adoptions/${animal.id}`;
  const logPath = `${basePath}/trackingLogs/${logId}`;

  try {
    await setDoc(doc(db, logPath), {
      ownerId: uid,
      adoptionId: animal.id,
      locationName: safeLocation,
      latitude,
      longitude,
      distanceDeltaKm,
      weather: safeWeather,
      activity: safeActivity,
      observationNotes: safeNotes,
      vitalityScore: vitality,
      activityScore,
      foragingScore: foraging,
      habitatScore: habitat,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, logPath);
  }

  let newlyAchievedCount = 0;
  const todayIso = new Date().toISOString().slice(0, 10);

  for (const milestoneItem of existingMilestones) {
    if (milestoneItem.status === 'achieved') continue;
    let nextProgressPct = milestoneItem.progressPct;
    let achieved = false;

    if (milestoneItem.category === 'Migration') {
      nextProgressPct = Math.min(100, Math.round((totalDistanceKm / 25) * 100));
      achieved = totalDistanceKm >= 25;
    } else if (milestoneItem.category === 'Health' && vitality >= 85) {
      nextProgressPct = Math.min(100, milestoneItem.progressPct + 34);
      achieved = nextProgressPct >= 100;
    }

    if (nextProgressPct !== milestoneItem.progressPct || achieved) {
      const milestonePath = `${basePath}/milestones/${milestoneItem.id}`;
      try {
        await updateDoc(doc(db, milestonePath), {
          progressPct: achieved ? 100 : nextProgressPct,
          status: achieved ? 'achieved' : 'in_progress',
          achievedAt: achieved ? todayIso : '',
          updatedAt: serverTimestamp(),
        });
        if (achieved) newlyAchievedCount += 1;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, milestonePath);
      }
    }
  }

  try {
    await updateDoc(doc(db, basePath), {
      currentLocation: safeLocation,
      latitude,
      longitude,
      distanceKm: totalDistanceKm,
      healthStatus: nextHealth,
      vitalityScore: vitality,
      activityScore,
      foragingScore: foraging,
      habitatScore: habitat,
      trackingCount: animal.trackingCount + 1,
      milestoneCount: animal.milestoneCount + newlyAchievedCount,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, basePath);
  }

  return {
    log: {
      id: logId,
      ownerId: uid,
      adoptionId: animal.id,
      locationName: safeLocation,
      latitude,
      longitude,
      distanceDeltaKm,
      weather: safeWeather,
      activity: safeActivity,
      observationNotes: safeNotes,
      vitalityScore: vitality,
      activityScore,
      foragingScore: foraging,
      habitatScore: habitat,
      createdAtMs: Date.now(),
    },
    updatedDistanceKm: totalDistanceKm,
    newlyAchievedCount,
  };
}

// Record a new story update for an adopted buddy, unlocking the Journal milestone if it was not previously achieved.
export async function saveStoryUpdate(params: {
  uid: string;
  animal: AdoptedAnimal;
  existingMilestones: Milestone[];
  trackingLogId: string;
  title: string;
  chapterSummary: string;
  narrative: string;
  behaviorInsight: string;
}): Promise<StoryUpdate> {
  const { uid, animal, existingMilestones, trackingLogId } = params;
  const storyId = generateCleanId('story');
  const basePath = `users/${uid}/adoptions/${animal.id}`;
  const storyPath = `${basePath}/stories/${storyId}`;

  const safeTitle = sanitizeString(
    params.title,
    BLUEPRINT_LIMITS.STORY_TITLE_MAX,
    'Field Dispatch'
  );
  const safeSummary = sanitizeString(
    params.chapterSummary,
    BLUEPRINT_LIMITS.STORY_SUMMARY_MAX,
    'Story recorded from telemetry.'
  );
  const safeNarrative = sanitizeString(
    params.narrative,
    BLUEPRINT_LIMITS.STORY_NARRATIVE_MAX,
    'Field narrative.'
  );
  const safeInsight = sanitizeString(
    params.behaviorInsight,
    BLUEPRINT_LIMITS.STORY_INSIGHT_MAX,
    'Species ecology observed.'
  );
  const safeLocation = sanitizeString(
    isGenericLocation(animal.currentLocation) ? animal.originLocation : animal.currentLocation,
    BLUEPRINT_LIMITS.LOCATION_MAX,
    'Wild Habitat'
  );

  try {
    await setDoc(doc(db, storyPath), {
      ownerId: uid,
      adoptionId: animal.id,
      trackingLogId: sanitizeString(trackingLogId, 128, ''),
      title: safeTitle,
      chapterSummary: safeSummary,
      narrative: safeNarrative,
      behaviorInsight: safeInsight,
      locationSnapshot: safeLocation,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, storyPath);
  }

  let unlockedJournal = 0;
  const journalMilestone = existingMilestones.find(
    (milestoneItem) => milestoneItem.category === 'Journal' && milestoneItem.status !== 'achieved'
  );
  if (journalMilestone) {
    const milestonePath = `${basePath}/milestones/${journalMilestone.id}`;
    try {
      await updateDoc(doc(db, milestonePath), {
        status: 'achieved',
        progressPct: 100,
        achievedAt: new Date().toISOString().slice(0, 10),
        updatedAt: serverTimestamp(),
      });
      unlockedJournal = 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, milestonePath);
    }
  }

  try {
    await updateDoc(doc(db, basePath), {
      storyCount: animal.storyCount + 1,
      milestoneCount: animal.milestoneCount + unlockedJournal,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, basePath);
  }

  return {
    id: storyId,
    ownerId: uid,
    adoptionId: animal.id,
    trackingLogId,
    title: safeTitle,
    chapterSummary: safeSummary,
    narrative: safeNarrative,
    behaviorInsight: safeInsight,
    locationSnapshot: safeLocation,
    createdAtMs: Date.now(),
  };
}

// Create a new custom milestone for an adopted buddy, with a title, description, and category.
export async function createCustomMilestone(params: {
  uid: string;
  adoptionId: string;
  title: string;
  description: string;
  category: MilestoneCategory;
}): Promise<Milestone> {
  const { uid, adoptionId, title, description, category } = params;
  const milestoneId = generateCleanId('ms');
  const milestonePath = `users/${uid}/adoptions/${adoptionId}/milestones/${milestoneId}`;

  const safeTitle = sanitizeString(
    title,
    BLUEPRINT_LIMITS.MILESTONE_TITLE_MAX,
    'Explorer Milestone'
  );
  const safeDescription = sanitizeString(
    description,
    BLUEPRINT_LIMITS.MILESTONE_DESC_MAX,
    'Custom explorer goal.'
  );

  try {
    await setDoc(doc(db, milestonePath), {
      ownerId: uid,
      adoptionId,
      title: safeTitle,
      description: safeDescription,
      category,
      status: 'in_progress',
      progressPct: 0,
      achievedAt: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, milestonePath);
  }

  return {
    id: milestoneId,
    ownerId: uid,
    adoptionId,
    title: safeTitle,
    description: safeDescription,
    category,
    status: 'in_progress',
    progressPct: 0,
    achievedAt: '',
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
}

// Mark a milestone as achieved for an adopted buddy, updating its status, progress percentage, and achieved date.
export async function completeMilestone(
  uid: string,
  animal: AdoptedAnimal,
  milestoneId: string
): Promise<void> {
  const basePath = `users/${uid}/adoptions/${animal.id}`;
  const milestonePath = `${basePath}/milestones/${milestoneId}`;
  const todayIso = new Date().toISOString().slice(0, 10);

  try {
    await updateDoc(doc(db, milestonePath), {
      status: 'achieved',
      progressPct: 100,
      achievedAt: todayIso,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, milestonePath);
  }

  try {
    await updateDoc(doc(db, basePath), {
      milestoneCount: animal.milestoneCount + 1,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, basePath);
  }
}