import { NextRequest, NextResponse } from 'next/server';
import { AnimalCategory, WildlifeCandidate } from '@/types';

const TAXON_MAP: Record<string, string> = {
  All: 'Mammalia,Aves,Reptilia,Amphibia,Actinopterygii,Insecta',
  Mammals: 'Mammalia',
  Birds: 'Aves',
  Marine: 'Actinopterygii,Mollusca,Mammalia',
  Reptiles: 'Reptilia',
  Amphibians: 'Amphibia',
  Insects: 'Insecta',
};

const REGION_COORDS: Record<string, { lat: number; lng: number; radius: number; label: string }> = {
  yellowstone: { lat: 44.428, lng: -110.5885, radius: 90, label: 'Yellowstone National Park, WY' },
  'monterey bay': { lat: 36.8044, lng: -121.9473, radius: 60, label: 'Monterey Bay, CA' },
  'olympic peninsula': { lat: 47.8021, lng: -123.6044, radius: 85, label: 'Olympic Peninsula, WA' },
  banff: { lat: 51.4968, lng: -115.9281, radius: 85, label: 'Banff National Park, AB' },
  galapagos: { lat: -0.7429, lng: -90.3048, radius: 120, label: 'Galapagos Islands, Ecuador' },
  'costa rica': { lat: 9.7489, lng: -83.7534, radius: 120, label: 'Monteverde & Osa, Costa Rica' },
  kruger: { lat: -23.9884, lng: 31.5547, radius: 110, label: 'Kruger National Park, South Africa' },
  'scottish highlands': { lat: 57.12, lng: -4.71, radius: 100, label: 'Scottish Highlands, UK' },
  everglades: { lat: 25.2866, lng: -80.8987, radius: 75, label: 'Everglades National Park, FL' },
  alaska: { lat: 63.1148, lng: -151.1926, radius: 160, label: 'Denali & Kenai, Alaska' },
  botswana: { lat: -22.3285, lng: 24.6849, radius: 180, label: 'Okavango & Chobe, Botswana' },
  uganda: { lat: 1.3733, lng: 32.2903, radius: 160, label: 'Uganda Wildlife Reserves' },
  arctic: { lat: 74.5, lng: 18.0, radius: 250, label: 'High Arctic & Svalbard' },
};

function normalizeCategory(iconicTaxon?: string, requestedType?: string): AnimalCategory {
  if (requestedType === 'Marine') return 'Marine';
  switch (iconicTaxon) {
    case 'Mammalia':
      return 'Mammals';
    case 'Aves':
      return 'Birds';
    case 'Actinopterygii':
    case 'Mollusca':
      return 'Marine';
    case 'Reptilia':
      return 'Reptiles';
    case 'Amphibia':
      return 'Amphibians';
    case 'Insecta':
    case 'Arachnida':
      return 'Insects';
    default:
      return (
        requestedType && requestedType !== 'All'
          ? requestedType
          : 'Other'
      ) as AnimalCategory;
  }
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'TrackTalesWildlifeApp/1.0 (https://tracktales.app)',
        Accept: 'application/json',
      },
      cache: 'no-store',
    });
    if (!response.ok) {
      throw new Error(`Upstream API returned ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

// GET handler for wildlife search API endpoint. Accepts query parameters for animal type, location, and species query, and returns a list of wildlife candidates from iNaturalist.
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const animalType = String(searchParams.get('type') || 'All').trim().slice(0, 40);
    const location = String(searchParams.get('location') ?? '').trim().slice(0, 120);
    const speciesQuery = String(searchParams.get('q') || '').trim().slice(0, 80);

    let placeId: number | null = null;
    let resolvedLocationLabel = location ? location : 'Worldwide Sightings';
    let fallbackLat: number | null = null;
    let fallbackLng: number | null = null;
    let radiusKm = 100;

    const lowerLoc = location.toLowerCase();
    const matchedPreset = Object.entries(REGION_COORDS).find(([key]) => lowerLoc.includes(key));

    if (location) {
      try {
        const placeUrl = `https://api.inaturalist.org/v1/places/autocomplete?q=${encodeURIComponent(location)}&per_page=3`;
        const placeData = await fetchJsonWithTimeout(placeUrl, 6000);
        if (Array.isArray(placeData?.results) && placeData.results.length > 0) {
          const topPlace = placeData.results[0];
          placeId = topPlace.id;
          resolvedLocationLabel = topPlace.display_name || topPlace.name || location;
          if (topPlace.location) {
            const [latStr, lngStr] = String(topPlace.location).split(',');
            const parsedLat = Number(latStr);
            const parsedLng = Number(lngStr);
            if (!Number.isNaN(parsedLat) && !Number.isNaN(parsedLng)) {
              fallbackLat = parsedLat;
              fallbackLng = parsedLng;
            }
          }
        }
      } catch {
        // Fall back to coordinate presets below
      }
    }

    if (placeId === null && matchedPreset) {
      fallbackLat = matchedPreset[1].lat;
      fallbackLng = matchedPreset[1].lng;
      radiusKm = matchedPreset[1].radius;
      resolvedLocationLabel = matchedPreset[1].label;
    }

    const queryParams = new URLSearchParams({
      photos: 'true',
      quality_grade: 'research',
      per_page: '24',
      order_by: 'observed_on',
      order: 'desc',
    });

    if (placeId !== null) {
      queryParams.set('place_id', String(placeId));
    } else if (fallbackLat !== null && fallbackLng !== null) {
      queryParams.set('lat', String(fallbackLat));
      queryParams.set('lng', String(fallbackLng));
      queryParams.set('radius', String(radiusKm));
    }

    queryParams.set('iconic_taxa', TAXON_MAP[animalType] || TAXON_MAP.All);

    if (speciesQuery) {
      queryParams.set('q', speciesQuery);
    } else if (animalType === 'Marine') {
      queryParams.set('q', 'sea');
    }

    const obsUrl = `https://api.inaturalist.org/v1/observations?${queryParams.toString()}`;
    const obsData = await fetchJsonWithTimeout(obsUrl, 9000);
    const rawResults = Array.isArray(obsData?.results) ? obsData.results : [];

    const seenTaxa = new Set<number>();
    const animals: WildlifeCandidate[] = [];

    for (const obs of rawResults) {
      const taxon = obs?.taxon;
      if (!taxon || !taxon.id || seenTaxa.has(taxon.id)) continue;

      const coords = Array.isArray(obs?.geojson?.coordinates)
        ? { lng: Number(obs.geojson.coordinates[0]), lat: Number(obs.geojson.coordinates[1]) }
        : obs?.location
          ? (() => {
              const [la, ln] = String(obs.location).split(',');
              return { lat: Number(la), lng: Number(ln) };
            })()
          : { lat: fallbackLat ?? 44.428, lng: fallbackLng ?? -110.5885 };

      if (Number.isNaN(coords.lat) || Number.isNaN(coords.lng)) continue;

      const rawPhoto =
        obs?.photos?.[0]?.url ||
        taxon?.default_photo?.medium_url ||
        taxon?.default_photo?.url ||
        '';
      const photoUrl = rawPhoto
        ? rawPhoto.replace('square.', 'medium.').replace('small.', 'medium.')
        : '';

      seenTaxa.add(taxon.id);
      animals.push({
        sourceId: `inat-${obs.id}`,
        commonName: taxon.preferred_common_name || taxon.name || 'Wild Specimen',
        scientificName: taxon.name || 'Species indeterminata',
        animalType: normalizeCategory(taxon.iconic_taxon_name, animalType),
        photoUrl,
        photoAttribution:
          obs?.photos?.[0]?.attribution ||
          taxon?.default_photo?.attribution ||
          'iNaturalist Observer',
        locationName: obs.place_guess || resolvedLocationLabel,
        latitude: Number(coords.lat.toFixed(4)),
        longitude: Number(coords.lng.toFixed(4)),
        observedOn: obs.observed_on || new Date().toISOString().slice(0, 10),
        conservationStatus:
          taxon?.conservation_status?.status_name ||
          (taxon?.threatened ? 'Threatened' : 'Monitored Wild'),
        wikipediaUrl: taxon.wikipedia_url || '',
        observationsCount: Number(taxon.observations_count || 1),
      });

      if (animals.length >= 12) break;
    }

    return NextResponse.json({
      source: 'iNaturalist Research-Grade API',
      resolvedLocation: resolvedLocationLabel,
      totalMatched: Number(obsData?.total_results || animals.length),
      animals,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          'Unable to reach the live iNaturalist wildlife database right now. Please try again or adjust your search region.',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 502 }
    );
  }
}