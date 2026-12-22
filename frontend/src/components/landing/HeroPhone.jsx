"use client";

import { useState } from "react";
import Image from "next/image";

// Copies of the phone outline stacked behind the screen give it a real edge
const LAYERS = Array.from({ length: 16 }, (_, i) => i + 1);

// Sample rates from the Plastik Palit Bigas program
const CARDS = [
  {
    title: "1 kg of cans",
    text: "Earns 15 pts",
    className: "top-[15%] -left-10 sm:-left-24",
  },
  {
    title: "Rice (1kg)",
    text: "Yours for 50 pts",
    className: "top-[45%] -right-8 sm:-right-20 delay-75",
  },
  {
    title: "Cooking oil (1L)",
    text: "Yours for 70 pts",
    className: "bottom-[13%] -left-8 sm:-left-20 delay-150",
  },
];

// The phone stands sideways with cards around it. On hover, or a tap
// where there is no hover, it turns to face the visitor and the cards hide.
export const HeroPhone = () => {
  const [isFacing, setIsFacing] = useState(false);

  // The mouse already turns it by hovering
  const handleClick = (e) => {
    if (e.nativeEvent.pointerType !== "mouse") setIsFacing(!isFacing);
  };

  return (
    <button
      type="button"
      aria-label="Turn the phone"
      aria-pressed={isFacing}
      onClick={handleClick}
      className="group relative block shrink-0 text-left rounded-[40px] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-accent w-62 lg:w-70 aspect-1200/2445 perspective-[1100px]"
    >
      <div className="absolute inset-x-4 bottom-0 h-16 translate-y-6 rounded-full bg-black/25 blur-2xl" />

      <div className={`absolute inset-0 transform-3d transition duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${isFacing ? "rotate-x-0 rotate-y-0 rotate-z-0 scale-105" : "rotate-x-6 rotate-y-32 -rotate-z-6 group-hover:rotate-x-0 group-hover:rotate-y-0 group-hover:rotate-z-0 group-hover:scale-105"}`}>
        {LAYERS.map((layer) => (
          <div
            key={layer}
            className="absolute inset-x-[0.8%] inset-y-[0.3%] rounded-[17%/8.4%] bg-linear-to-b from-[#d9ccb0] via-[#8d8168] to-[#c9bb9c]"
            style={{ transform: `translateZ(${layer * -2}px)` }}
          />
        ))}
        <Image
          src="/landing/phone-home.webp"
          alt="Ecoaid resident home screen with contribution and points"
          fill
          priority
          sizes="300px"
        />
      </div>

      {CARDS.map((card) => (
        <div
          key={card.title}
          aria-hidden="true"
          className={`absolute pointer-events-none bg-surface rounded-2xl shadow-xl px-4 py-3 whitespace-nowrap transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${isFacing ? "opacity-0 scale-75" : "group-hover:opacity-0 group-hover:scale-75"} ${card.className}`}
        >
          <p className="font-semibold text-dark">{card.title}</p>
          <p className="text-sm font-medium text-accent">{card.text}</p>
        </div>
      ))}
    </button>
  );
};
