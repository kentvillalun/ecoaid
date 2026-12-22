"use client";

import { useRef, useState } from "react";
import Image from "next/image";

const LAYERS = Array.from({ length: 16 }, (_, i) => i + 1);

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

export const HeroPhone = () => {
  const [isFacing, setIsFacing] = useState(false);

  const isMouse = useRef(false);

  const handlePointerEnter = (e) => {
    isMouse.current = e.pointerType === "mouse";
    if (isMouse.current) setIsFacing(true);
  };

  const handlePointerLeave = () => {
    if (isMouse.current) setIsFacing(false);
    isMouse.current = false;
  };

  const handleClick = () => {
    if (!isMouse.current) setIsFacing(!isFacing);
  };

  return (
    <button
      type="button"
      aria-label="Turn the phone"
      aria-pressed={isFacing}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      className="relative block shrink-0 text-left rounded-[40px] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-accent w-62 lg:w-70 aspect-1200/2445 perspective-[1100px]"
    >
      <div className="absolute inset-x-4 bottom-0 h-16 translate-y-6 rounded-full bg-black/25 blur-2xl" />

      <div className={`absolute inset-0 transform-3d transition duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${isFacing ? "rotate-x-0 rotate-y-0 rotate-z-0 scale-105" : "rotate-x-6 rotate-y-32 -rotate-z-6"}`}>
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
          className={`absolute pointer-events-none bg-surface rounded-2xl shadow-xl px-4 py-3 whitespace-nowrap transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${isFacing ? "opacity-0 scale-75" : ""} ${card.className}`}
        >
          <p className="font-semibold text-dark">{card.title}</p>
          <p className="text-sm font-medium text-accent">{card.text}</p>
        </div>
      ))}
    </button>
  );
};
