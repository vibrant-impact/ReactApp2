'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Compass, Heart, BookOpen, Award, ArrowRight, Sparkles } from 'lucide-react';
import { useExplorer } from '../context/ExplorerContext';
import { CATEGORY_FALLBACK_IMAGES, WELCOME_HERO_IMAGE } from '../utils/wildlifeHelpers';

const FEATURED_HABITATS = [
  {
    title: 'Yellowstone Forest',
    location: 'Yellowstone, WY',
    type: 'Mammals',
    blurb: 'Spot wolves, elk, and bears roaming through misty pine valleys.',
    image: CATEGORY_FALLBACK_IMAGES.Mammals,
  },
  {
    title: 'Monterey Kelp Cove',
    location: 'Monterey Bay, CA',
    type: 'Marine',
    blurb: 'Find playful sea otters, seals, and coastal ocean neighbors.',
    image: CATEGORY_FALLBACK_IMAGES.Marine,
  },
  {
    title: 'Olympic Woodland',
    location: 'Olympic Peninsula, WA',
    type: 'Birds',
    blurb: 'Look up for owls, eagles, and songbirds perched in giant cedars.',
    image: CATEGORY_FALLBACK_IMAGES.Birds,
  },
  {
    title: 'Galapagos Reef',
    location: 'Galapagos Islands',
    type: 'Reptiles',
    blurb: 'Meet sea turtles and sun-loving island reptiles by bright blue water.',
    image: CATEGORY_FALLBACK_IMAGES.Reptiles,
  },
];

const EXPLORER_STEPS = [
  {
    stepNumber: '01',
    title: 'Pick a Place & Animal',
    body: 'Choose birds, mammals, ocean friends, or reptiles anywhere in the world and see real wild sightings.',
    cardStyle: 'bg-[#F0F9FF] border-[#BAE6FD] text-[#0C4A6E]',
    iconColor: 'text-[#0284C7]',
    Icon: Compass,
  },
  {
    stepNumber: '02',
    title: 'Adopt & Give a Name',
    body: 'Pick your favorite wild buddy, give them a fun name and TrackTales tag, and add them to your club.',
    cardStyle: 'bg-[#ECFDF5] border-[#A7F3D0] text-[#064E3B]',
    iconColor: 'text-[#16A34A]',
    Icon: Heart,
  },
  {
    stepNumber: '03',
    title: 'Ping & Read Stories',
    body: 'Ping your buddy to see where they traveled, read short AI storybooks with fun facts, and earn badges!',
    cardStyle: 'bg-[#FFFBEB] border-[#FDE68A] text-[#78350F]',
    iconColor: 'text-[#D97706]',
    Icon: BookOpen,
  },
];

// Landing page introducing TrackTales and quick habitat starting points
export default function WelcomePage() {
  const router = useRouter();
  const { adoptedAnimals, setExplorePreset } = useExplorer();
  const adoptedCount = adoptedAnimals.length;

  const handleGoExplore = (preset?: { location: string; type: string }) => {
    setExplorePreset(preset || null);
    router.push('/explore');
  };

  return (
    <div className="space-y-12">
      <section className="bg-[#FFFFFF] border-2 border-[#E0F2FE] storybookShadow rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-center space-y-5">
          <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-extrabold text-[#15803D]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Junior Wildlife Explorer Club · Real Nature Sightings</span>
          </div>

          <h1 className="fontDisplay text-4xl sm:text-5xl font-bold tracking-tight text-[#0F172A] leading-[1.1] [text-wrap:balance]">
            Track wild animals, name your buddy, and read their tales!
          </h1>

          <p className="text-base text-[#475569] leading-relaxed max-w-xl">
            Explore real birds, mammals, ocean creatures, and reptiles spotted around the world.
            Adopt your favorites, ping them for live adventure updates, and collect fun AI
            storybooks with real nature facts!
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => handleGoExplore()}
              style={{ borderRadius: '1rem' }}
              className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] active:translate-y-0.5 rounded-2xl meadowButtonShadow transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] focus-visible:ring-offset-2"
            >
              <span>Start Exploring Wildlife</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <Link
              href="/my-animals"
              style={{ borderRadius: '1rem', textDecoration: 'none' }}
              className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-bold text-[#0C4A6E] bg-[#F0F9FF] hover:bg-[#E0F2FE] border-2 border-[#BAE6FD] rounded-2xl no-underline transition-colors whitespace-nowrap"
            >
              <span>
                {adoptedCount > 0 ? `Visit My Animals (${adoptedCount})` : 'Visit My Animals'}
              </span>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[420px] bg-[#E0F2FE]">
          <img
            src={WELCOME_HERO_IMAGE.src}
            alt="Sunny storybook meadow and sparkling river with a red fox, golden eagle, river otter, and smiling frog"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="fontDisplay text-2xl sm:text-3xl font-bold text-[#0F172A]">
              How TrackTales Works
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Three easy steps to become a junior wildlife tracker.
            </p>
          </div>
          {adoptedCount > 0 && (
            <Link
              href="/storybook"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#15803D] hover:text-[#166534] no-underline"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>Open Storybook</span>
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 trackTalesCard rounded-3xl">
          {EXPLORER_STEPS.map(({ stepNumber, title, body, cardStyle, iconColor, Icon }) => (
            <div key={stepNumber} className={`rounded-3xl border-2 p-6 space-y-3 ${cardStyle}`}>
              <div className="flex items-center justify-between">
                <span className="fontDisplay text-2xl font-bold opacity-60 tabular-nums">
                  {stepNumber}.
                </span>
                <Icon className={`w-6 h-6 ${iconColor}`} aria-hidden="true" />
              </div>
              <h3 className="fontDisplay text-xl font-bold">{title}</h3>
              <p className="text-sm opacity-90 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="fontDisplay text-2xl sm:text-3xl font-bold text-[#0F172A]">
              Pick a Wild Place to Visit First
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Tap any postcard to jump straight to real wild animals spotted there!
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] px-3 py-1.5 rounded-full">
            <Award className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
            <span>Earn explorer badges as your buddies travel</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURED_HABITATS.map((habitat) => (
            <button
              key={habitat.title}
              type="button"
              onClick={() => handleGoExplore({ location: habitat.location, type: habitat.type })}
              style={{ borderRadius: '1.5rem' }}
              className="group text-left bg-[#FFFFFF] border-2 border-[#E2E8F0] hover:border-[#34D399] rounded-3xl overflow-hidden flex flex-col transition-all hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#F1F5F9]">
                <img
                  src={habitat.image.src}
                  alt={habitat.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#0369A1]">
                    {habitat.type} · {habitat.location}
                  </p>
                  <h3 className="mt-1 fontDisplay text-lg font-bold text-[#0F172A]">
                    {habitat.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#475569] leading-relaxed">{habitat.blurb}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D] group-hover:text-[#166534]">
                  <span>Explore here</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}