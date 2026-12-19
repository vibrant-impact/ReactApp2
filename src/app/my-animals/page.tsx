'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Compass, ArrowRight, Radio, BookOpen, Trash2, Plus } from 'lucide-react';
import { useExplorer } from '../../context/ExplorerContext';
import { HealthStatus } from '../../types';
import { formatCoordinates } from '../../utils/wildlifeHelpers';
import { WildlifePhoto } from '../../components/WildlifePhoto';
import journalImage from '../../assets/images/journal.png';

function HealthStatusBadge({ status }: { status: HealthStatus }) {
  if (status === 'Alert') {
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3]">
        Needs Care
      </span>
    );
  }
  if (status === 'Monitoring') {
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]">
        Watch Closely
      </span>
    );
  }
  return (
    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#ECFDF5] text-[#15803D] border border-[#A7F3D0]">
      Feeling Great
    </span>
  );
}

// Dashboard of chosen animal buddies; clicking a buddy opens /my-animals/[animalId]
export default function MyAnimalsDashboardPage() {
  const { user, adoptedAnimals, signIn, requestDeleteAnimal, selectAnimal } = useExplorer();

  if (!user) {
    return (
      <div className="bg-[#FFFFFF] border-2 border-[#E0F2FE] storybookShadow rounded-3xl p-12 text-center max-w-2xl mx-auto">
        <Compass className="w-10 h-10 text-[#16A34A] mx-auto" aria-hidden="true" />
        <h1 className="mt-4 fontDisplay text-3xl font-bold text-[#0F172A]">
          My TrackTales Buddies
        </h1>
        <p className="mt-2 text-sm text-[#475569] leading-relaxed">
          Sign in with Google to view your adopted animal buddies, pick one to open its tracking
          updates and story journal, and earn explorer badges!
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => void signIn()}
            className="px-6 py-3 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] rounded-xl meadowButtonShadow transition-all"
          >
            Sign in with Google
          </button>
          <Link
            href="/explore"
            className="px-5 py-3 text-xs font-bold text-[#0C4A6E] bg-[#F0F9FF] hover:bg-[#E0F2FE] border-2 border-[#BAE6FD] rounded-xl no-underline transition-colors"
          >
            Explore Wild Animals First
          </Link>
        </div>
      </div>
    );
  }

  if (adoptedAnimals.length === 0) {
    return (
      <div className="bg-[#FFFFFF] border-2 border-[#E0F2FE] storybookShadow rounded-3xl p-12 text-center max-w-2xl mx-auto">
        <Compass className="w-10 h-10 text-[#16A34A] mx-auto" aria-hidden="true" />
        <h1 className="mt-4 fontDisplay text-3xl font-bold text-[#0F172A]">
          No Animal Buddies Chosen Yet!
        </h1>
        <p className="mt-2 text-sm text-[#475569] leading-relaxed">
          Head over to Explore to spot real wild animals, adopt your favorites, and give them fun
          names. Each buddy will appear here as a card you can open!
        </p>
        <Link
          href="/explore"
          className="mt-6 inline-flex items-center gap-2 px-6 py-3 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] rounded-xl meadowButtonShadow no-underline transition-all"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Find My First Buddy</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#E0F2FE] pb-5">
        <div>
          <h1 className="fontDisplay text-3xl sm:text-4xl font-bold text-[#0F172A]">
            My Animal Buddies ({adoptedAnimals.length})
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Click any buddy card to open their dedicated tracking map, ping updates, and story
            journal!
          </p>
        </div>

        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] rounded-xl meadowButtonShadow no-underline transition-all whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Adopt Another Buddy</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {adoptedAnimals.map((animal) => (
          <article
            key={animal.id}
            className="bg-[#FFFFFF] border-2 border-[#E0F2FE] hover:border-[#6EE7B7] storybookShadow rounded-3xl overflow-hidden flex flex-col justify-between transition-all hover:-translate-y-1"
          >
            <div>
              <Link
                href={`/my-animals/${animal.id}`}
                onClick={() => selectAnimal(animal.id)}
                className="block aspect-[4/3] bg-[#F0F9FF] overflow-hidden"
              >
                <WildlifePhoto
                  src={animal.photoUrl}
                  category={animal.animalType}
                  alt={animal.customName}
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                />
              </Link>

              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0369A1]">
                    {animal.animalType} · <span className="fontMonoTabular">{animal.tagCode}</span>
                  </span>
                  <HealthStatusBadge status={animal.healthStatus} />
                </div>

                <div>
                  <Link
                    href={`/my-animals/${animal.id}`}
                    onClick={() => selectAnimal(animal.id)}
                    className="no-underline"
                  >
                    <h2 className="fontDisplay text-2xl font-bold text-[#0F172A] hover:text-[#15803D] transition-colors">
                      {animal.customName}
                    </h2>
                  </Link>
                  <p className="text-xs font-semibold text-[#475569]">{animal.commonName}</p>
                </div>

                <div className="text-xs text-[#64748B] space-y-1 pt-2 border-t border-[#F0F9FF]">
                  <p className="truncate" title={animal.currentLocation}>
                    Spot: <span className="font-semibold text-[#334155]">{animal.currentLocation}</span>
                  </p>
                  <p className="fontMonoTabular text-[11px]">
                    {formatCoordinates(animal.latitude, animal.longitude)}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                  <div className="bg-[#F0F9FF] rounded-xl p-2">
                    <p className="text-[10px] font-bold text-[#075985]">Distance</p>
                    <p className="fontMonoTabular text-sm font-bold text-[#0F172A]">
                      {animal.distanceKm.toFixed(1)} km
                    </p>
                  </div>
                  <div className="bg-[#ECFDF5] rounded-xl p-2">
                    <p className="text-[10px] font-bold text-[#065F46]">Pings</p>
                    <p className="fontMonoTabular text-sm font-bold text-[#0F172A]">
                      {animal.trackingCount}
                    </p>
                  </div>
                  <div className="bg-[#FFFBEB] rounded-xl p-2">
                    <p className="text-[10px] font-bold text-[#78350F]">Stories</p>
                    <p className="fontMonoTabular text-sm font-bold text-[#0F172A]">
                      {animal.storyCount}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 pb-5 pt-2 flex items-center justify-between gap-2">
              <Link
                href={`/my-animals/${animal.id}`}
                onClick={() => selectAnimal(animal.id)}
                style={{ borderRadius: '1rem', textDecoration: 'none' }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] rounded-2xl meadowButtonShadow no-underline transition-all whitespace-nowrap"
              >
                <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                <Image
                  src={journalImage}
                  alt=""
                  width={20}
                  height={20}
                  className="w-5 h-5 object-contain shrink-0"
                  aria-hidden="true"
                />
                <span>Open Tracker &amp; Journal</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>

              <button
                type="button"
                onClick={() => requestDeleteAnimal(animal)}
                aria-label={`Delete ${animal.customName}`}
                title={`Delete ${animal.customName}`}
                className="p-2.5 text-[#BE123C] bg-[#FFF1F2] hover:bg-[#FFE4E6] border border-[#FECDD3] rounded-xl transition-colors"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}