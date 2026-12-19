import { NextRequest, NextResponse } from 'next/server';

// POST handler for wildlife ping API endpoint. Accepts telemetry data for a tracked animal and generates a simulated next location, weather, and activity report.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      commonName,
      animalType,
      currentLocation,
      latitude,
      longitude,
      vitalityScore,
    } = body ?? {};

    const baseLat = Number(latitude);
    const baseLng = Number(longitude);
    if (Number.isNaN(baseLat) || Number.isNaN(baseLng)) {
      return NextResponse.json({ error: 'Valid latitude and longitude are required.' }, { status: 400 });
    }

    const mobilityScale =
      animalType === 'Birds'
        ? 0.14
        : animalType === 'Marine'
          ? 0.11
          : animalType === 'Mammals'
            ? 0.06
            : animalType === 'Reptiles'
              ? 0.012
              : animalType === 'Amphibians'
                ? 0.008
                : animalType === 'Insects'
                  ? 0.005
                  : 0.02;
    const bearing = Math.random() * Math.PI * 2;
    const step = (0.35 + Math.random() * 0.65) * mobilityScale;
    const nextLat = Math.max(-85, Math.min(85, Number((baseLat + Math.cos(bearing) * step).toFixed(4))));
    const nextLng = Math.max(-179, Math.min(179, Number((baseLng + Math.sin(bearing) * step).toFixed(4))));

    let locationName = String(currentLocation || 'Field Sector');
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const nearUrl = `https://api.inaturalist.org/v1/observations?lat=${nextLat}&lng=${nextLng}&radius=25&per_page=1`;
      const nearRes = await fetch(nearUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': 'TrackTalesWildlifeApp/1.0 (https://tracktales.app)' },
        cache: 'no-store',
      });
      clearTimeout(timer);
      if (nearRes.ok) {
        const nearData = await nearRes.json();
        const guess = nearData?.results?.[0]?.place_guess;
        if (guess && typeof guess === 'string' && guess.trim().length > 2) {
          locationName = guess.trim().slice(0, 150);
        }
      }
    } catch {
      const northSouth = nextLat >= baseLat ? 'North' : 'South';
      const eastWest = nextLng >= baseLng ? 'East' : 'West';
      const baseClean = String(currentLocation || 'Field Sector').split('·')[0].trim();
      locationName = `${baseClean} · ${northSouth}-${eastWest} Corridor`.slice(0, 150);
    }

    const weatherPool = [
      'Clear dawn, 11°C, light NW breeze',
      'High coastal mist, 14°C, calm winds',
      'Partly cloudy, 17°C, rising thermal lift',
      'Crisp dusk, 8°C, low humidity',
      'Light drizzle, 12°C, steady barometer',
      'Bright afternoon, 20°C, gentle crosswind',
    ];

    const activityByType: Record<string, string[]> = {
      Birds: ['Soaring thermal updrafts', 'Perched along ridge canopy', 'Foraging near riparian edge', 'Migratory glide pattern'],
      Mammals: ['Traversing game trail', 'Foraging in meadow clearing', 'Resting in sheltered timber', 'Territorial patrol sweep'],
      Marine: ['Diving near kelp shelf', 'Cruising coastal current', 'Foraging in tidal channel', 'Surfacing in calm cove'],
      Reptiles: ['Basking on sunlit outcrop', 'Foraging along shoreline', 'Gliding through seagrass bed', 'Sheltering under warm bank'],
      Amphibians: ['Calling near vernal pool', 'Foraging in mossy undergrowth', 'Resting along creek stones'],
      Insects: ['Nectar foraging across meadow', 'Riding warm afternoon breeze', 'Roosting in sheltered foliage'],
    };

    const activities = activityByType[String(animalType)] || activityByType.Mammals;
    const weather = weatherPool[Math.floor(Math.random() * weatherPool.length)];
    const activity = activities[Math.floor(Math.random() * activities.length)];

    const clampScore = (val: number) => Math.max(55, Math.min(99, Math.round(val)));
    const prevVitality = Number(vitalityScore || 86);

    return NextResponse.json({
      locationName,
      latitude: nextLat,
      longitude: nextLng,
      weather,
      activity,
      observationNotes: `Automated tag ping for ${commonName || 'tracked buddy'}. Signal steady during ${activity.toLowerCase()}.`,
      vitalityScore: clampScore(prevVitality + (Math.random() * 10 - 4)),
      activityScore: clampScore(76 + Math.random() * 21),
      foragingScore: clampScore(74 + Math.random() * 22),
      habitatScore: clampScore(78 + Math.random() * 19),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: 'Failed to generate telemetry ping.',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}