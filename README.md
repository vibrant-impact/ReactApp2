# TrackTales

TrackTales is a kid-friendly Next.js wildlife exploration, buddy-tracking, and AI storybook app built with Tailwind CSS v4, Firebase (Auth + Firestore), the iNaturalist API, and Gemini.

## Features

- **Welcome & Habitat Launchpad (`/`)**: Introduces the Junior Wildlife Explorer Club with quick-start habitat cards (`Yellowstone, WY`, `Monterey Bay, CA`, `Olympic Peninsula, WA`, `Galapagos Islands`).
- **Decoupled Wildlife Explorer (`/explore`)**:
  - Independent **Explore Place** and **Find Animal** (worldwide) searches plus toggleable **Quick Places** chips and **Animal Group** tabs.
  - Custom hero artwork (`explore_hero.png`) and category fallback photos via `WildlifePhoto`.
  - **Adopt & Name** modal with suggested names, tag codes, and notes.
- **My Animals Dashboard (`/my-animals`)**: Card grid of adopted buddies showing tag codes, health status, distance, pings, stories, and delete actions.
- **Buddy Workspace (`/my-animals/[animalId]`)**:
  - **Map & Logbook**: Interactive SVG `TelemetryRoutePlot`, expandable ping logbook, and trail reset (`Start Fresh`).
  - **Journal**: Closed book → newest-first Table of Contents (scrollable after ~5 entries) → single story reader, plus custom story prompts.
  - **Health**: Energy, playfulness, snack-finding, and habitat meters alongside `HealthTrendChart`.
  - **Badges**: 16-badge PNG sticker shelf (locked badges greyed out, earned badges in full color), auto-unlocks for time-of-day and custom prompts, and an inline **+ Add Custom Goal** form.
- **Storybook Library (`/storybook`)**: Cover → Animals Table of Contents → per-buddy Entries Table of Contents → single-page reader with previous/next navigation.

## Tech Stack

- **Framework**: Next.js (App Router) + React
- **Styling**: Tailwind CSS v4 (`globals.css`, Fredoka, Nunito, JetBrains Mono)
- **Backend / Data**: Firebase Authentication (Google) & Cloud Firestore
- **APIs**: iNaturalist sightings API (`/api/wildlife/search`, `/api/wildlife/ping`) & Gemini story generation (`/api/stories/generate`)

## Screenshots

### Welcome & Explore
| Welcome Page | Explore Wildlife |
| :---: | :---: |
| ![Welcome Page](./screenshots/welcome_view.png) | ![Explore Wildlife](./screenshots/explore_view.png) |

### My Buddies & Storybook Library
| My Animal Buddies | Storybook Library |
| :---: | :---: |
| ![My Animal Buddies](./screenshots/buddies_view.png) | ![Storybook Library](./screenshots/storybook_view.png) |

### Buddy Workspace (Boss)
| Map & Logbook | Journal Entry |
| :---: | :---: |
| ![Boss Map View](./screenshots/boss_map_view.png) | ![Boss Story View](./screenshots/boss_story_view.png) |

| Health Meters & Trend | Explorer Badges |
| :---: | :---: |
| ![Boss Health View](./screenshots/boss_health_view.png) | ![Boss Badge View](./screenshots/boss_badge_view.png) |

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables in `.env.local`:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
3. Publish Firestore security rules allowing authenticated users (`request.auth.uid == userId`) to read/write their `users/{userId}` document and nested `adoptions` subcollections (`trackingLogs`, `stories`, `milestones`).
4. Run the development server:
   ```bash
   npm run dev
   ```

## Repository Notes

- Target GitHub repository: `ReactApp2`
- Before pushing, verify `types.ts` has only one `AdoptedAnimal` definition and run `npm run lint` and `npm run build`.