'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { User } from 'firebase/auth';
import { LogIn, LogOut } from 'lucide-react';
import tracktalesLogo from '../assets/images/tracktales-logo.png';

interface TopNavigationProps {
  user: User | null;
  authReady: boolean;
  adoptedCount: number;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

const ROUTE_ITEMS: Array<{ path: string; label: string }> = [
  { path: '/', label: 'Welcome' },
  { path: '/explore', label: 'Explore' },
  { path: '/my-animals', label: 'My Animals' },
  { path: '/storybook', label: 'Storybook' },
];

// TopNavigation component renders the top navigation bar with logo, navigation links, and user account actions.
export const TopNavigation: React.FC<TopNavigationProps> = ({
  user,
  authReady,
  adoptedCount,
  onSignIn,
  onSignOut,
}) => {
  const pathname = usePathname();

  const isRouteActive = (targetPath: string) => {
    if (targetPath === '/') return pathname === '/';
    return pathname === targetPath || pathname.startsWith(`${targetPath}/`);
  };

  const firstName = user?.displayName?.split(' ')[0] || 'Explorer';
  const userInitial = firstName[0]?.toUpperCase() || 'E';

  return (
    <header className="sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-md border-b-2 border-[#E0F2FE]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
        {/* Two-Tone Logo & Wordmark */}
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 shrink-0 no-underline hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] rounded-xl"
          style={{ textDecoration: 'none' }}
        >
          <Image
            src={tracktalesLogo}
            alt="TrackTales logo"
            width={42}
            height={42}
            className="w-10 h-10 object-contain shrink-0"
            preload
          />
          <span className="fontDisplay text-2xl font-extrabold tracking-tight leading-none">
            <span className="text-[#15803D]">Track</span>
            <span className="text-[#EA580C]">Tales</span>
          </span>
        </Link>

        {/* Pill Navigation Menu */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-1.5"
        >
          {ROUTE_ITEMS.map((item) => {
            const active = isRouteActive(item.path);
            const label =
              item.path === '/my-animals' && adoptedCount > 0
                ? `${item.label} (${adoptedCount})`
                : item.label;

            return (
              <Link
                key={item.path}
                href={item.path}
                style={{ textDecoration: 'none' }}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap no-underline ${
                  active
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Sign In / User Account Button */}
        <div className="shrink-0">
          {!authReady ? (
            <div className="w-28 h-9 rounded-full bg-[#F1F5F9] animate-pulse trackTalesPill" />
          ) : user ? (
            <button
              type="button"
              onClick={() => void onSignOut()}
              title="Tap to sign out"
              style={{ borderRadius: '9999px' }}
              className="trackTalesPill inline-flex items-center gap-2 pl-1.5 pr-4 py-1.5 bg-[#ECFDF5] hover:bg-[#FFF1F2] border-2 border-[#A7F3D0] hover:border-[#FECDD3] text-[#065F46] hover:text-[#9F1239] text-xs font-bold transition-all cursor-pointer"
            >
              <span
                style={{ borderRadius: '9999px' }}
                className="w-6 h-6 bg-[#16A34A] text-[#FFFFFF] inline-flex items-center justify-center text-[11px] font-extrabold shrink-0"
              >
                {userInitial}
              </span>
              <span className="hidden sm:inline">{firstName}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void onSignIn()}
              style={{ borderRadius: '9999px' }}
              className="trackTalesPill inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] meadowButtonShadow active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
            >
              <span>Sign in</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};