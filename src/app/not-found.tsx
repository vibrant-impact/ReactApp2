import Link from 'next/link';
import Image from 'next/image';
import { Compass, Home, Search } from 'lucide-react';
import tracktalesLogo from '../assets/images/tracktales-logo.png';

// This is the 404 Not Found page for TrackTales. It is displayed when a user navigates to a route that does not exist in the application. The page provides a friendly message and links to navigate back to the home page or explore wild animals.
export default function NotFound() {
  return (
    <div className="bg-[#FFFFFF] border-2 border-[#E0F2FE] storybookShadow rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto my-8 space-y-6">
      <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-[#F0F9FF] border-2 border-[#BAE6FD] mx-auto">
        <Image
          src={tracktalesLogo}
          alt="TrackTales fox mascot"
          width={76}
          height={76}
          className="w-18 h-18 object-contain"
          preload
        />
      </div>

      <div className="space-y-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-3 py-1 rounded-full">
          <Compass className="w-3.5 h-3.5" aria-hidden="true" />
          <span>404 · Trail Not Found</span>
        </p>

        <h1 className="fontDisplay text-3xl sm:text-4xl font-bold text-[#0F172A]">
          Oops! Looks like our fox wandered off the map!
        </h1>

        <p className="text-sm text-[#475569] max-w-md mx-auto leading-relaxed">
          We checked every pawprint and hollow log, but this page doesn&apos;t exist in
          TrackTales. Let&apos;s head back to the trail!
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-[#FFFFFF] bg-[#16A34A] hover:bg-[#15803D] rounded-xl meadowButtonShadow no-underline transition-colors"
        >
          <Home className="w-4 h-4" aria-hidden="true" />
          <span>Back to Welcome</span>
        </Link>

        <Link
          href="/explore"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-[#0C4A6E] bg-[#F0F9FF] hover:bg-[#E0F2FE] border-2 border-[#BAE6FD] rounded-xl no-underline transition-colors"
        >
          <Search className="w-4 h-4" aria-hidden="true" />
          <span>Explore Wild Animals</span>
        </Link>
      </div>
    </div>
  );
}