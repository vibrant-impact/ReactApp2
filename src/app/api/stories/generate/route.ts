import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';

type StoryMood = 'upbeat' | 'cozy-curious' | 'brave-steady';

const STORY_EVENTS = [
  'following faint paw or hoof prints along a quiet trail',
  'pausing to listen to wind rustling through branches or tall grass',
  'searching carefully for a hidden snack in a tricky spot',
  'watching a distant neighbor animal from a safe, respectful distance',
  'finding a sheltered nook to rest and catch a second wind',
  'noticing a change in the sky or breeze and adjusting their pace',
];

function inferSeason(observedOn?: string, latitude?: number): string {
  const parsedDate = observedOn ? new Date(observedOn) : new Date();
  const month = Number.isNaN(parsedDate.getTime())
    ? new Date().getUTCMonth() + 1
    : parsedDate.getUTCMonth() + 1;
  const isSouthernHemisphere = typeof latitude === 'number' && latitude < 0;

  let season = 'spring';
  if (month === 12 || month === 1 || month === 2) season = 'winter';
  else if (month >= 3 && month <= 5) season = 'spring';
  else if (month >= 6 && month <= 8) season = 'summer';
  else season = 'autumn';

  if (isSouthernHemisphere) {
    if (season === 'winter') return 'summer';
    if (season === 'summer') return 'winter';
    if (season === 'spring') return 'autumn';
    return 'spring';
  }
  return season;
}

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

function pickStorySpin(params: {
  vitalityScore: number;
  activityScore: number;
  foragingScore: number;
  conservationStatus?: string;
}): { mood: StoryMood; positivityLabel: string; eventHook: string; conservationGuidance: string } {
  const avgScore =
    (Number(params.vitalityScore || 80) +
      Number(params.activityScore || 80) +
      Number(params.foragingScore || 80)) /
    3;

  const statusText = String(params.conservationStatus || '').toLowerCase();
  const isImperiledOrProtected =
    statusText.includes('imperiled') ||
    statusText.includes('endangered') ||
    statusText.includes('threatened') ||
    statusText.includes('vulnerable');

  const moodPool: StoryMood[] =
    avgScore < 68
      ? ['cozy-curious', 'brave-steady']
      : avgScore < 82
        ? ['cozy-curious', 'upbeat', 'brave-steady']
        : ['upbeat', 'cozy-curious'];

  const mood = moodPool[Math.floor(Math.random() * moodPool.length)];
  const eventHook = STORY_EVENTS[Math.floor(Math.random() * STORY_EVENTS.length)];

  const positivityLabel =
    mood === 'upbeat'
      ? 'Playful & energetic'
      : mood === 'cozy-curious'
        ? 'Gentle, curious & observant'
        : 'Steady, calm & resilient';

  const conservationGuidance = isImperiledOrProtected
    ? `This species is listed as "${params.conservationStatus}". Gently weave in one age-appropriate, hopeful sentence about why protecting wild habitats and giving animals space helps keep this rare species safe—without making the animal sound sick or scary.`
    : 'Keep the focus on curious wildlife exploration and habitat discovery.';

  return { mood, positivityLabel, eventHook, conservationGuidance };
}

// POST handler for AI story generation API endpoint. Accepts telemetry and animal data, constructs a prompt, and returns a short children's storybook adventure based on real tracking updates.
export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured in .env.local.' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const {
      customName,
      commonName,
      scientificName,
      animalType,
      conservationStatus,
      observedOn,
      originLocation,
      currentLocation,
      latitude,
      longitude,
      distanceKm,
      healthStatus,
      vitalityScore,
      activityScore,
      foragingScore,
      customPrompt,
      recentLogs,
      achievedMilestones,
      explorerLocalTime,
    } = body ?? {};

    if (!customName || !commonName) {
      return NextResponse.json(
        { error: 'Missing required animal name or species information.' },
        { status: 400 }
      );
    }

    const animalClock = getAnimalLocalTimeInfo(Number(longitude ?? 0));
    const timeOfDay = animalClock.timeOfDayLabel;
    const safeExplorerTime = String(explorerLocalTime || '').trim().slice(0, 40);

    const ai = new GoogleGenAI({ apiKey });
    const season = inferSeason(observedOn, Number(latitude));
    const spin = pickStorySpin({
      vitalityScore: Number(vitalityScore ?? 85),
      activityScore: Number(activityScore ?? 80),
      foragingScore: Number(foragingScore ?? 82),
      conservationStatus: String(conservationStatus || ''),
    });

    const cleanedCustomIdea = String(customPrompt ?? '').trim().slice(0, 220);
    const activeEventHook = cleanedCustomIdea || spin.eventHook;
    const formattedSeasonPrefix = season ? `${season[0].toUpperCase()}${season.slice(1)} ` : '';

    const formattedLogs = Array.isArray(recentLogs)
      ? recentLogs
          .slice(0, 6)
          .map(
            (logItem: any, idx: number) =>
              `${idx + 1}. Location: ${logItem.locationName} (${logItem.latitude}, ${logItem.longitude}), Moved: +${logItem.distanceDeltaKm} km, Weather: ${logItem.weather}, Activity: ${logItem.activity}, Vitality: ${logItem.vitalityScore}/100, Note: ${logItem.observationNotes || 'None'}`
          )
          .join('\n')
      : 'Initial tagging and sanctuary check-in.';

    const milestonesText =
      Array.isArray(achievedMilestones) && achievedMilestones.length > 0
        ? achievedMilestones
            .slice(0, 5)
            .map((milestoneItem: any) => milestoneItem.title)
            .join(', ')
        : 'Initial Tag Activation';

    const prompt = `Write a short, whimsical children's storybook adventure about an adopted wild animal based on its real tracking updates and story spin!

Animal Hero:
- Name: ${String(customName).slice(0, 60)}
- Animal Kind: ${String(commonName).slice(0, 100)} (${String(scientificName || '').slice(0, 120)})
- Group: ${String(animalType || 'Wildlife').slice(0, 40)}
- Conservation Status: ${String(conservationStatus || 'Monitored Wild').slice(0, 60)}
- Season & Sighting Date: ${season} (observed ${String(observedOn || 'recently').slice(0, 30)})
- Habitat Local Time: ${animalClock.localTimeLabel} (${timeOfDay} where the animal lives!)
- Explorer Local Time: ${safeExplorerTime || 'Unknown'}
- Time of Day Rule: Match all lighting, greetings, and animal activity strictly to ${timeOfDay} at the animal's habitat (${animalClock.localTimeLabel})—even if it is a different time of day for the explorer! Do NOT say "Good morning" if it is evening or night where the animal lives.
- Home Habitat: ${String(originLocation || '').slice(0, 160)}
- Latest Spot: ${String(currentLocation || '').slice(0, 160)}
- Total Journey So Far: ${Number(distanceKm || 0).toFixed(1)} km
- Check-In Status: ${String(healthStatus || 'Nominal')} (Energy ${Number(vitalityScore || 85)}/100, Playful Activity ${Number(activityScore || 80)}/100, Snack Finding ${Number(foragingScore || 82)}/100)
- Badges & Milestones: ${milestonesText}

Story Spin for This Tale:
- Story Tone: ${spin.positivityLabel} (${spin.mood})
- Moment / Event to Weave In: ${activeEventHook}
${cleanedCustomIdea ? `- Explorer Custom Idea: ${cleanedCustomIdea}` : ''}
- Conservation Note: ${spin.conservationGuidance}

Latest Tracking Clues (newest first):
${formattedLogs}

Storytelling Guidelines:
- Write like an enchanting children's picture book—warm, imaginative, varied, and fun to read aloud.
- Match the ${season} season and latest weather/location clues naturally (do NOT mention green summer grass if the season is winter or late autumn unless the weather/notes say otherwise).
- Weave in "${activeEventHook}" naturally and honor the conservation note.
- Keep it SHORT and punchy: 65 to 110 words total, in 1 or 2 breezy paragraphs.
- Include one fun, kid-friendly real-world "Did you know?" nature fact about ${String(commonName).slice(0, 100)} connected to the story.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: {
        systemInstruction:
          "You are an award-winning children's storybook author who turns real wildlife tracking updates into short, varied, joyful mini-adventures with age-appropriate nature wonder and gentle conservation care.",
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: "Playful children's storybook chapter title under 75 characters.",
            },
            chapterSummary: {
              type: Type.STRING,
              description: "One cheerful sentence teasing today's mini-adventure under 140 characters.",
            },
            narrative: {
              type: Type.STRING,
              description: "A short 65-to-110-word children's story in 1 or 2 lively paragraphs.",
            },
            behaviorInsight: {
              type: Type.STRING,
              description: 'One short kid-friendly real nature fact about this species (1-2 sentences).',
            },
          },
          required: ['title', 'chapterSummary', 'narrative', 'behaviorInsight'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      throw new Error('Model returned an empty story update.');
    }

    const cleanedJson = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(cleanedJson);
    } catch {
      parsed = {
        title: `${String(customName).slice(0, 60)}'s ${formattedSeasonPrefix}Tale`,
        chapterSummary: `${spin.positivityLabel} adventure near ${String(currentLocation || 'the wild').slice(0, 100)}.`,
        narrative: cleanedJson,
        behaviorInsight: `${String(commonName)} is a real wild species tracked by nature observers around the world.`,
      };
    }

    return NextResponse.json({
      title: String(parsed.title || `${customName}'s Wild Adventure`).slice(0, 140),
      chapterSummary: String(parsed.chapterSummary || 'Telemetry field update recorded.').slice(0, 260),
      narrative: String(parsed.narrative || '').slice(0, 4000),
      behaviorInsight: String(parsed.behaviorInsight || '').slice(0, 800),
    });
  } catch (error) {
    console.error('[POST /api/stories/generate] Error:', error);
    return NextResponse.json(
      {
        error: 'Failed to generate AI story update. Check GEMINI_API_KEY in .env.local and try again.',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}