import React from "react";
import { useTranslation } from "react-i18next";
import heroMysuruImg from "./hero-mysuru.webp";
import ctaBannerMysuruImg from "./cta-banner-mysuru.webp";

// Image slot helpers for custom landing photography.
export const HERO_IMAGE_SRC = heroMysuruImg;
export const HERO_IMAGE_ALT = "Mysuru Palace illuminated at golden hour";

export const CTA_BANNER_IMAGE_SRC = ctaBannerMysuruImg;
export const CTA_BANNER_IMAGE_ALT = "Aerial twilight skyline of illuminated Mysuru";

export function HeroPlaceholderArtwork() {
  return (
    <svg
      viewBox="0 0 1200 900"
      width={1200}
      height={900}
      aria-hidden="true"
      className="w-full h-full object-cover landing-hero-mask select-none"
    >
      <defs>
        <linearGradient id="heroSkyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#DCEEF8" />
          <stop offset="52%" stopColor="#CBE4F6" />
          <stop offset="100%" stopColor="#F5DFC6" />
        </linearGradient>
        <linearGradient id="palaceDomeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#D97706" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#0F2A5C" stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id="heroGroundGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0F2A5C" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#01875B" stopOpacity="0.14" />
        </linearGradient>
      </defs>

      <rect width="1200" height="900" fill="url(#heroSkyGrad)" />

      {/* Warm horizon glow */}
      <circle cx="830" cy="430" r="240" fill="#FDE68A" fillOpacity="0.38" />
      <circle cx="830" cy="430" r="150" fill="#FCD34D" fillOpacity="0.28" />

      {/* Distant hills (Chamundi ridge feel) */}
      <path
        d="M0 640 Q280 540 560 610 T1200 580 L1200 900 L0 900 Z"
        fill="#0F2A5C"
        fillOpacity="0.08"
      />

      {/* Stylized Mysuru heritage silhouette (geometric arches & domes, zero photos) */}
      <g transform="translate(260, 290)">
        {/* Side wings */}
        <rect x="60" y="250" width="760" height="190" rx="8" fill="#0F2A5C" fillOpacity="0.15" />
        <rect x="130" y="200" width="620" height="65" rx="6" fill="#0F2A5C" fillOpacity="0.18" />

        {/* Central spire & dome */}
        <rect x="355" y="135" width="170" height="305" rx="8" fill="#0F2A5C" fillOpacity="0.22" />
        <path d="M370 135 C370 65, 510 65, 510 135 Z" fill="url(#palaceDomeGrad)" />
        <rect x="436" y="42" width="8" height="32" rx="4" fill="#B45309" fillOpacity="0.45" />

        {/* Flanking corner domes */}
        <path d="M135 200 C135 150, 215 150, 215 200 Z" fill="url(#palaceDomeGrad)" />
        <path d="M665 200 C665 150, 745 150, 745 200 Z" fill="url(#palaceDomeGrad)" />
        <path d="M250 185 C250 142, 318 142, 318 185 Z" fill="url(#palaceDomeGrad)" />
        <path d="M562 185 C562 142, 630 142, 630 185 Z" fill="url(#palaceDomeGrad)" />

        {/* Colonnade arches */}
        {[110, 185, 260, 390, 445, 550, 625, 700].map((x) => (
          <path
            key={x}
            d={`M${x} 410 L${x} 330 C${x} 308, ${x + 38} 308, ${x + 38} 330 L${x + 38} 410 Z`}
            fill="#F5FAFD"
            fillOpacity="0.48"
          />
        ))}
      </g>

      {/* Civic foliage clusters left and right */}
      <circle cx="200" cy="700" r="110" fill="#01875B" fillOpacity="0.22" />
      <circle cx="290" cy="725" r="85" fill="#01875B" fillOpacity="0.18" />
      <circle cx="1050" cy="680" r="125" fill="#01875B" fillOpacity="0.24" />
      <circle cx="945" cy="720" r="95" fill="#0F2A5C" fillOpacity="0.16" />

      {/* Ground plaza */}
      <rect x="0" y="720" width="1200" height="180" fill="url(#heroGroundGrad)" />

      {/* Clean location pin & road repair accent floating subtle card */}
      <g transform="translate(860, 210)">
        <rect width="190" height="96" rx="18" fill="#FFFFFF" fillOpacity="0.88" />
        <circle cx="48" cy="48" r="24" fill="#01875B" fillOpacity="0.14" />
        <circle cx="48" cy="44" r="9" fill="#01875B" />
        <rect x="86" y="34" width="76" height="10" rx="5" fill="#0F2A5C" fillOpacity="0.65" />
        <rect x="86" y="54" width="54" height="8" rx="4" fill="#64748B" fillOpacity="0.45" />
      </g>
    </svg>
  );
}

export function BannerPlaceholderArtwork() {
  return (
    <svg
      viewBox="0 0 1200 400"
      width={1200}
      height={400}
      aria-hidden="true"
      className="w-full h-full object-cover landing-banner-mask select-none"
    >
      <defs>
        <linearGradient id="bannerSkyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0D2B47" />
          <stop offset="100%" stopColor="#163F66" />
        </linearGradient>
      </defs>
      <rect width="1200" height="400" fill="url(#bannerSkyGrad)" />

      {/* Subtle architectural evening skyline lines */}
      <path
        d="M240 400 L240 270 L320 270 L320 220 L370 180 L420 220 L420 270 L510 270 L510 190 L570 140 L630 190 L630 270 L730 270 L730 165 L790 120 L850 165 L850 270 L960 270 L960 220 L1050 220 L1050 400 Z"
        fill="#FFFFFF"
        fillOpacity="0.10"
      />
      {/* Illuminated cityscape windows */}
      {[355, 375, 550, 570, 590, 770, 790, 810, 995, 1015].map((x, idx) => (
        <rect
          key={x}
          x={x}
          y={idx % 2 === 0 ? "225" : "248"}
          width="8"
          height="12"
          rx="2"
          fill="#F7B307"
          fillOpacity="0.55"
        />
      ))}
      <circle cx="960" cy="110" r="85" fill="#01875B" fillOpacity="0.24" />
      <circle cx="620" cy="310" r="90" fill="#2563EB" fillOpacity="0.16" />
    </svg>
  );
}

export function HeroMedia({ className = "w-full h-full object-cover select-none" } = {}) {
  const { t } = useTranslation();

  if (HERO_IMAGE_SRC) {
    return (
      <img
        src={HERO_IMAGE_SRC}
        alt={t("landing.hero.image_alt", HERO_IMAGE_ALT)}
        width={1045}
        height={846}
        decoding="async"
        className={className}
      />
    );
  }
  return <HeroPlaceholderArtwork />;
}

export function CtaBannerMedia() {
  if (CTA_BANNER_IMAGE_SRC) {
    return (
      <img
        src={CTA_BANNER_IMAGE_SRC}
        alt=""
        width={1200}
        height={400}
        loading="lazy"
        decoding="async"
        aria-hidden="true"
        className="w-full h-full object-cover object-[center_45%] select-none"
      />
    );
  }
  return <BannerPlaceholderArtwork />;
}
