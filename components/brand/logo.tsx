"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Fettle brand mark — low-poly torso.
 * Prefers /logo.png (drop your PNG into public/logo.png); falls back to a
 * built-in vector recreation so the brand never breaks.
 */
export function FettleMark({
  className,
  rounded = true,
}: {
  className?: string;
  rounded?: boolean;
}) {
  const [imgOk, setImgOk] = useState(true);
  return (
    <span
      className={cn(
        "grid place-items-center overflow-hidden bg-white",
        rounded && "rounded-2xl",
        className
      )}
    >
      {imgOk ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/logo.png"
          alt=""
          aria-hidden="true"
          className="h-full w-full object-contain p-[8%]"
          onError={() => setImgOk(false)}
        />
      ) : (
        <PolyTorso className="h-[82%] w-[82%]" />
      )}
    </span>
  );
}

export function PolyTorso({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 200" className={className} aria-hidden="true">
      {/* head */}
      <polygon points="110,12 93,33 110,42" fill="#6d28d9" />
      <polygon points="110,12 127,33 110,42" fill="#14b8a6" />
      <polygon points="93,33 110,42 99,55" fill="#8b5cf6" />
      <polygon points="127,33 110,42 121,55" fill="#0ea5e9" />
      {/* neck */}
      <polygon points="99,55 121,55 110,68" fill="#4f46e5" />
      {/* traps */}
      <polygon points="99,55 110,68 68,76" fill="#7c3aed" />
      <polygon points="121,55 110,68 152,76" fill="#2dd4bf" />
      {/* shoulder caps */}
      <polygon points="68,76 44,90 64,106" fill="#9333ea" />
      <polygon points="152,76 176,90 156,106" fill="#0d9488" />
      {/* chest */}
      <polygon points="110,68 68,76 90,112" fill="#6366f1" />
      <polygon points="110,68 152,76 130,112" fill="#38bdf8" />
      <polygon points="110,68 90,112 110,126" fill="#7c73ff" />
      <polygon points="110,68 130,112 110,126" fill="#22d3ee" />
      {/* arms */}
      <polygon points="44,90 64,106 42,146" fill="#a855f7" />
      <polygon points="64,106 42,146 62,156" fill="#7e22ce" />
      <polygon points="176,90 156,106 178,146" fill="#14b8a6" />
      <polygon points="156,106 178,146 158,156" fill="#0e7490" />
      {/* torso lower */}
      <polygon points="90,112 110,126 96,170" fill="#8b5cf6" />
      <polygon points="130,112 110,126 124,170" fill="#0ea5e9" />
      <polygon points="110,126 96,170 110,184 124,170" fill="#6d28d9" />
      {/* constellation */}
      <g stroke="#ffffff" strokeOpacity="0.65" strokeWidth="1.1">
        <line x1="95" y1="82" x2="110" y2="100" />
        <line x1="125" y1="86" x2="110" y2="100" />
        <line x1="110" y1="100" x2="88" y2="122" />
        <line x1="110" y1="100" x2="133" y2="120" />
        <line x1="88" y1="122" x2="106" y2="142" />
        <line x1="133" y1="120" x2="106" y2="142" />
        <line x1="106" y1="142" x2="118" y2="158" />
      </g>
      <g fill="#ffffff">
        <circle cx="95" cy="82" r="3" />
        <circle cx="125" cy="86" r="3" />
        <circle cx="110" cy="100" r="3.4" />
        <circle cx="88" cy="122" r="2.7" />
        <circle cx="133" cy="120" r="2.7" />
        <circle cx="106" cy="142" r="3" />
        <circle cx="118" cy="158" r="2.4" />
      </g>
    </svg>
  );
}
