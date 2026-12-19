export type AnimalCategory =
  | 'Mammals'
  | 'Birds'
  | 'Marine'
  | 'Reptiles'
  | 'Amphibians'
  | 'Insects'
  | 'Other';

export type HealthStatus = 'Nominal' | 'Monitoring' | 'Alert';
export type AdoptionStatus = 'active' | 'released';
export type MilestoneCategory = 'Migration' | 'Health' | 'Habitat' | 'Journal' | 'Custom';
export type MilestoneStatus = 'in_progress' | 'achieved';

// The WildlifeCandidate interface represents the structure of a wildlife candidate object, which includes various properties related to the animal's identification, classification, location, and conservation status.
export interface WildlifeCandidate {
  sourceId: string;
  commonName: string;
  scientificName: string;
  animalType: AnimalCategory;
  photoUrl: string;
  photoAttribution: string;
  locationName: string;
  latitude: number;
  longitude: number;
  observedOn: string;
  conservationStatus: string;
  wikipediaUrl: string;
  observationsCount: number;
}

// AdoptedAnimal, TrackingLog, StoryUpdate, and Milestone interfaces represent the data structures for adopted animals, their tracking logs, story updates, and milestones respectively.
export interface AdoptedAnimal {
  id: string;
  ownerId: string;
  customName: string;
  tagCode: string;
  commonName: string;
  scientificName: string;
  animalType: AnimalCategory;
  conservationStatus: string;
  observedOn: string;
  photoUrl: string;
  sourceId: string;
  originLocation: string;
  currentLocation: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  healthStatus: HealthStatus;
  vitalityScore: number;
  activityScore: number;
  foragingScore: number;
  habitatScore: number;
  trackingCount: number;
  storyCount: number;
  milestoneCount: number;
  notes: string;
  status: AdoptionStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

// TrackingLog interface represents the structure of a tracking log entry for an adopted animal, including details about the location, weather, activity, and various scores related to the animal's health and behavior.
export interface TrackingLog {
  id: string;
  ownerId: string;
  adoptionId: string;
  locationName: string;
  latitude: number;
  longitude: number;
  distanceDeltaKm: number;
  weather: string;
  activity: string;
  observationNotes: string;
  vitalityScore: number;
  activityScore: number;
  foragingScore: number;
  habitatScore: number;
  createdAtMs: number;
}

// StoryUpdate interface represents the structure of a story update entry for an adopted animal, including details about the title, chapter summary, narrative, behavior insight, and location snapshot.
export interface StoryUpdate {
  id: string;
  ownerId: string;
  adoptionId: string;
  trackingLogId: string;
  title: string;
  chapterSummary: string;
  narrative: string;
  behaviorInsight: string;
  locationSnapshot: string;
  createdAtMs: number;
}

// Milestone interface represents the structure of a milestone entry for an adopted animal, including details about the title, description, category, status, progress percentage, and timestamps for achievement and updates.
export interface Milestone {
  id: string;
  ownerId: string;
  adoptionId: string;
  title: string;
  description: string;
  category: MilestoneCategory;
  status: MilestoneStatus;
  progressPct: number;
  achievedAt: string;
  createdAtMs: number;
  updatedAtMs: number;
}

// Validation limits aligned with firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  TAG_PATTERN: /^[A-Z0-9-]+$/,
  DISPLAY_NAME_MAX: 80,
  CUSTOM_NAME_MAX: 60,
  TAG_CODE_MAX: 24,
  COMMON_NAME_MAX: 100,
  SCIENTIFIC_NAME_MAX: 120,
  PHOTO_URL_MAX: 500,
  SOURCE_ID_MAX: 64,
  LOCATION_MAX: 160,
  NOTES_MAX: 500,
  WEATHER_MAX: 80,
  ACTIVITY_MAX: 120,
  OBSERVATION_NOTES_MAX: 600,
  STORY_TITLE_MAX: 140,
  STORY_SUMMARY_MAX: 260,
  STORY_NARRATIVE_MAX: 4000,
  STORY_INSIGHT_MAX: 800,
  MILESTONE_TITLE_MAX: 120,
  MILESTONE_DESC_MAX: 300,
} as const;

// Utility functions for sanitizing and clamping values, as well as deriving health status based on scores.
export function sanitizeString(value: string, maxLength: number, fallbackValue = ''): string {
  const cleaned = String(value ?? '').trim().slice(0, maxLength);
  return cleaned.length > 0 ? cleaned : fallbackValue;
}

// Normalize explorer tag codes to uppercase letters, digits, and dashes with a TT- fallback
export function sanitizeTagCode(value: string): string {
  const cleaned = String(value ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, BLUEPRINT_LIMITS.TAG_CODE_MAX);
  return cleaned.length >= 2 ? cleaned : `TT-${Math.floor(1000 + Math.random() * 9000)}`;
}

// Clamp numeric values to a specified range, ensuring they are valid numbers and rounded appropriately.
export function clampScore(value: number): number {
  if (Number.isNaN(value)) return 80;
  return Math.max(0, Math.min(100, Math.round(value)));
}

// Clamp latitude and longitude values to valid ranges, ensuring they are valid numbers and rounded to four decimal places.
export function clampLatitude(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(-90, Math.min(90, Number(value.toFixed(4))));
}

// Clamp longitude values to valid ranges, ensuring they are valid numbers and rounded to four decimal places.
export function clampLongitude(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(-180, Math.min(180, Number(value.toFixed(4))));
}

// Derive health status based on vitality, foraging, and habitat scores, returning a corresponding HealthStatus value.
export function deriveHealthStatus(
  vitality: number,
  foraging: number,
  habitat: number
): HealthStatus {
  const averageScore = (vitality + foraging + habitat) / 3;
  if (vitality < 55 || averageScore < 60) return 'Alert';
  if (vitality < 75 || averageScore < 76) return 'Monitoring';
  return 'Nominal';
}