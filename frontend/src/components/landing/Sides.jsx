"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Reveal } from "./Reveal";
import { SIDES } from "@/lib/landingContent";

export const Sides = () => {
  const [activeId, setActiveId] = useState(SIDES[0].id);
  const active = SIDES.find((side) => side.id === activeId);

  // The nav links open a tab through the URL: #for-residents or #for-barangay
  useEffect(() => {
    const selectFromHash = () => {
      const id = window.location.hash.slice(1);
      if (SIDES.some((side) => side.id === id)) setActiveId(id);
    };

    selectFromHash();
    window.addEventListener("hashchange", selectFromHash);
    return () => window.removeEventListener("hashchange", selectFromHash);
  }, []);

  // Keep the URL on the open tab, so its nav link works again after a switch
  const selectTab = (id) => {
    setActiveId(id);
    window.history.replaceState(null, "", `#${id}`);
  };

  // Arrow keys move between the two tabs
  const handleKeyDown = (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const other = SIDES.find((side) => side.id !== activeId);
    selectTab(other.id);
    document.getElementById(`tab-${other.id}`).focus();
  };

  return (
    <section className="relative max-w-300 mx-auto px-6 py-16 lg:py-24">
      {SIDES.map((side) => (
        <span key={side.id} id={side.id} className="absolute top-0 scroll-mt-18" />
      ))}

      <Reveal className="flex flex-col items-center gap-8">
        <h2 className="font-baloo font-semibold text-dark text-4xl lg:text-5xl text-center text-balance">
          One system, two sides
        </h2>

        <div
          role="tablist"
          aria-label="Who Ecoaid is for"
          onKeyDown={handleKeyDown}
          className="flex gap-1 p-1 bg-surface rounded-[18px]"
        >
          {SIDES.map((side) => (
            <button
              key={side.id}
              id={`tab-${side.id}`}
              type="button"
              role="tab"
              aria-selected={side.id === activeId}
              aria-controls="side-panel"
              tabIndex={side.id === activeId ? 0 : -1}
              onClick={() => selectTab(side.id)}
              className={`px-4 sm:px-6 py-3 rounded-[14px] text-sm sm:text-base font-semibold whitespace-nowrap cursor-pointer transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${side.id === activeId ? "gradient-button bg-accent text-white" : "text-gray-600 hover:text-dark"}`}
            >
              {side.tab}
            </button>
          ))}
        </div>

        <div
          id="side-panel"
          role="tabpanel"
          aria-labelledby={`tab-${activeId}`}
          className="w-full lg:min-h-146 bg-surface rounded-3xl px-6 py-10 lg:p-16 flex flex-col lg:flex-row items-center justify-between gap-10 lg:gap-16"
        >
          <div className="w-full lg:flex-1 flex flex-col gap-6">
            <h3 className="font-baloo font-semibold text-dark text-3xl lg:text-4xl text-balance">
              {active.heading}
            </h3>
            <ul className="flex flex-col gap-3">
              {active.bullets.map((bullet) => (
                <li key={bullet} className="flex gap-3 font-medium">
                  <span className="mt-2 w-2 h-2 shrink-0 rounded-full bg-success" />
                  {bullet}
                </li>
              ))}
            </ul>
            {activeId === "for-barangay" && (
              <a
                href="#partner"
                className="gradient-button bg-accent text-white text-center font-semibold px-6 py-3.5 rounded-[14px] sm:self-start hover:opacity-90 active:scale-98 transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ease-out transform hover:-translate-y-0.5"
              >
                Bring it to your barangay
              </a>
            )}
          </div>

          {activeId === "for-residents" ? (
            <Image
              src="/landing/phone-home.webp"
              alt="Resident home screen"
              width={800}
              height={1630}
              className="w-55 lg:mr-24"
            />
          ) : (
            <Image
              src="/landing/laptop-dashboard.webp"
              alt="Barangay staff dashboard on a laptop"
              width={1290}
              height={790}
              className="w-full lg:w-155"
            />
          )}
        </div>
      </Reveal>
    </section>
  );
};
