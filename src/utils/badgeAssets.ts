import type { StaticImageData } from 'next/image';
import { MilestoneCategory } from '../types';
import bestBuddyBadge from '../assets/images/badges/best_buddy.png';
import chatterboxBadge from '../assets/images/badges/chatterbox.png';
import explorerTrailBadge from '../assets/images/badges/explorer_trail.png';
import firstTaleBadge from '../assets/images/badges/first_tale.png';
import habitatHeroBadge from '../assets/images/badges/habitat_hero.png';
import healthStreakBadge from '../assets/images/badges/health_streak.png';
import pingActivatedBadge from '../assets/images/badges/ping_activated.png';
import snackDetectiveBadge from '../assets/images/badges/snack_detective.png';
import specialMilestoneBadge from '../assets/images/badges/special_milestone.png';
import storytellerSparkBadge from '../assets/images/badges/storyteller_spark.png';
import trailBlazer50Badge from '../assets/images/badges/trail_blazer_50.png';
import trailBlazer100Badge from '../assets/images/badges/trail_blazer_100.png';
import weatherWatcherBadge from '../assets/images/badges/weather_watcher.png';
import globeTrotterBadge from '../assets/images/badges/globe_trotter.png';
import dawnExplorerBadge from '../assets/images/badges/dawn_explorer.png';
import nightOwlBadge from '../assets/images/badges/night_owl.png';

// Resolve the appropriate badge image based on the milestone title and category, returning a StaticImageData object for rendering in the UI.
export function resolveBadgeImage(title: string, category: MilestoneCategory): StaticImageData {
  const normalizedTitle = title.toLowerCase();

  if (normalizedTitle.includes('100 km') || normalizedTitle.includes('blazer 100')) {
    return trailBlazer100Badge;
  }
  if (normalizedTitle.includes('50 km') || normalizedTitle.includes('blazer 50')) {
    return trailBlazer50Badge;
  }
  if (normalizedTitle.includes('25 km') || normalizedTitle.includes('explorer trail')) {
    return explorerTrailBadge;
  }
  if (normalizedTitle.includes('globe') || normalizedTitle.includes('passport')) {
    return globeTrotterBadge;
  }
  if (normalizedTitle.includes('dawn') || normalizedTitle.includes('morning')) {
    return dawnExplorerBadge;
  }
  if (normalizedTitle.includes('night owl') || normalizedTitle.includes('midnight')) {
    return nightOwlBadge;
  }
  if (normalizedTitle.includes('weather')) {
    return weatherWatcherBadge;
  }
  if (normalizedTitle.includes('snack') || normalizedTitle.includes('forag')) {
    return snackDetectiveBadge;
  }
  if (normalizedTitle.includes('storyteller') || normalizedTitle.includes('prompt')) {
    return storytellerSparkBadge;
  }
  if (normalizedTitle.includes('chatterbox') || normalizedTitle.includes('5 stories')) {
    return chatterboxBadge;
  }
  if (normalizedTitle.includes('first') && normalizedTitle.includes('tale')) {
    return firstTaleBadge;
  }
  if (normalizedTitle.includes('best buddy')) {
    return bestBuddyBadge;
  }
  if (normalizedTitle.includes('habitat hero') || normalizedTitle.includes('conservation')) {
    return habitatHeroBadge;
  }
  if (normalizedTitle.includes('ping tag') || normalizedTitle.includes('activated')) {
    return pingActivatedBadge;
  }
  if (normalizedTitle.includes('health') || normalizedTitle.includes('streak')) {
    return healthStreakBadge;
  }

  if (category === 'Migration') return explorerTrailBadge;
  if (category === 'Health') return healthStreakBadge;
  if (category === 'Habitat') return pingActivatedBadge;
  if (category === 'Journal') return firstTaleBadge;
  return specialMilestoneBadge;
}