import type { StaticImageData } from 'next/image';
import { AnimalCategory } from '../types';
import heroWildlifeSanctuaryPhoto from '../assets/images/hero_wildlife_sanctuary_1797112217962.jpg';
import welcomeWildlifeExplorerPhoto from '../assets/images/welcome_wildlife_explorer_1797117418321.jpg';
import wildlifeMammalWolfPhoto from '../assets/images/wildlife_mammal_wolf_1797112220572.jpg';
import wildlifeBirdOwlPhoto from '../assets/images/wildlife_bird_owl_1797112220802.jpg';
import wildlifeMarineOtterPhoto from '../assets/images/wildlife_marine_otter_1797112220958.jpg';
import wildlifeReptileTurtlePhoto from '../assets/images/wildlife_reptile_turtle_1797112219349.jpg';

// Static ES image imports ensure Next.js bundles every asset cleanly for production
export const HERO_BANNER_IMAGE: StaticImageData = heroWildlifeSanctuaryPhoto;
export const WELCOME_HERO_IMAGE: StaticImageData = welcomeWildlifeExplorerPhoto;

export const CATEGORY_FALLBACK_IMAGES: Record<AnimalCategory, StaticImageData> = {
  Mammals: wildlifeMammalWolfPhoto,
  Birds: wildlifeBirdOwlPhoto,
  Marine: wildlifeMarineOtterPhoto,
  Reptiles: wildlifeReptileTurtlePhoto,
  Amphibians: wildlifeReptileTurtlePhoto,
  Insects: wildlifeBirdOwlPhoto,
  Other: wildlifeMammalWolfPhoto,
};

export function getFallbackPhoto(category: AnimalCategory | string): string {
  const fallbackAsset =
    CATEGORY_FALLBACK_IMAGES[category as AnimalCategory] || CATEGORY_FALLBACK_IMAGES.Mammals;
  return fallbackAsset.src;
}

// Compute great-circle distance in kilometers between two GPS fixes
export function haversineDistanceKm(
  latitudeOne: number,
  longitudeOne: number,
  latitudeTwo: number,
  longitudeTwo: number
): number {
  const earthRadiusKm = 6371;
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const deltaLatitude = toRadians(latitudeTwo - latitudeOne);
  const deltaLongitude = toRadians(longitudeTwo - longitudeOne);
  const haversineTerm =
    Math.sin(deltaLatitude / 2) * Math.sin(deltaLatitude / 2) +
    Math.cos(toRadians(latitudeOne)) *
      Math.cos(toRadians(latitudeTwo)) *
      Math.sin(deltaLongitude / 2) *
      Math.sin(deltaLongitude / 2);
  const centralAngle = 2 * Math.atan2(Math.sqrt(haversineTerm), Math.sqrt(1 - haversineTerm));
  return Number((earthRadiusKm * centralAngle).toFixed(2));
}

// Format GPS coordinates as a human-readable string with N/S and E/W indicators
export function formatCoordinates(latitude: number, longitude: number): string {
  const latitudeDirection = latitude >= 0 ? 'N' : 'S';
  const longitudeDirection = longitude >= 0 ? 'E' : 'W';
  return `${Math.abs(latitude).toFixed(3)}°${latitudeDirection}, ${Math.abs(longitude).toFixed(3)}°${longitudeDirection}`;
}

// Format a timestamp in milliseconds as a short date string (e.g., "Jan 1, 2024")
export function formatShortDate(timestampMs: number): string {
  if (!timestampMs) return 'Just now';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(timestampMs));
}

// Format a timestamp in milliseconds as a date and time string (e.g., "Jan 1, 2024, 3:45 PM")
export function formatDateTime(timestampMs: number): string {
  if (!timestampMs) return 'Just now';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestampMs));
}

// Compute local time information for an animal sighting based on its longitude, returning a formatted label and time-of-day classification
export function getAnimalLocalTimeInfo(longitude: number, now: Date = new Date()): {
  localTimeLabel: string;
  timeOfDayLabel: 'morning' | 'afternoon' | 'evening' | 'night';
  utcOffsetHours: number;
} {
  const safeLongitude = Number.isNaN(longitude) ? 0 : Math.max(-180, Math.min(180, longitude));
  // Approximate solar/timezone offset: 15 degrees longitude = 1 hour from UTC
  const utcOffsetHours = Math.round(safeLongitude / 15);
  const shiftedMs = now.getTime() + utcOffsetHours * 60 * 60 * 1000;
  const shiftedDate = new Date(shiftedMs);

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
    utcOffsetHours,
  };
}

// Format the current local time for display in the wildlife explorer interface, returning a string like "3:45 PM"
export function formatExplorerLocalTime(now: Date = new Date()): string {
  return now.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

// Quick access locations for wildlife exploration, providing a curated list of notable habitats and regions around the world.
export const QUICK_LOCATIONS = [
  'Yellowstone, WY',
  'Monterey Bay, CA',
  'Olympic Peninsula, WA',
  'Banff, Canada',
  'Costa Rica',
  'Galapagos Islands',
  'Scottish Highlands',
  'Everglades, FL',
];

// Predefined animal categories for filtering and organizing wildlife sightings, each with a unique identifier and display label.
export const ANIMAL_CATEGORIES: Array<{ id: string; label: string }> = [
  { id: 'All', label: 'All Wildlife' },
  { id: 'Birds', label: 'Birds' },
  { id: 'Mammals', label: 'Mammals' },
  { id: 'Marine', label: 'Marine' },
  { id: 'Reptiles', label: 'Reptiles' },
  { id: 'Amphibians', label: 'Amphibians' },
  { id: 'Insects', label: 'Insects' },
];