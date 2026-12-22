"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";
import { LogoWithName } from "@/components/branding/LogoWithName";
import { NAV_LINKS } from "@/lib/landingContent";

export const LandingNav = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const headerRef = useRef(null);
  const toggleRef = useRef(null);

  // Escape or a tap outside closes the mobile menu
  useEffect(() => {
    if (!isMenuOpen) return;

    const handleKeyDown = (e) => {
      if (e.key !== "Escape") return;
      setIsMenuOpen(false);
      toggleRef.current.focus();
    };
    const handlePointerDown = (e) => {
      if (!headerRef.current.contains(e.target)) setIsMenuOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isMenuOpen]);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 bg-surface/85 backdrop-blur-md"
    >
      <nav
        aria-label="Main"
        className="max-w-300 mx-auto px-6 h-18 flex items-center justify-between"
      >
        <LogoWithName nameSize="text-2xl" className="max-w-34" />

        <div className="hidden lg:flex items-center gap-8">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="py-2 text-sm font-medium text-gray-600 hover:text-accent transition-colors duration-300 text-nowrap ease-out"
            >
              {link.label}
            </a>
          ))}
        </div>
        <Link
          href="/signup"
          className="hidden lg:block gradient-button bg-accent text-white text-sm font-semibold px-5 py-3 rounded-[14px] whitespace-nowrap hover:opacity-90 active:scale-98 transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent transform hover:-translate-y-0.5"
        >
          Sign up
        </Link>

        <button
          ref={toggleRef}
          type="button"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-menu"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          className="lg:hidden -mr-2 w-11 h-11 flex items-center justify-center rounded-[14px] text-dark cursor-pointer focus-visible:outline-2 focus-visible:outline-accent"
        >
          {isMenuOpen ? <XMarkIcon className="w-7" /> : <Bars3Icon className="w-7" />}
        </button>

        <MotionConfig reducedMotion="user">
          <AnimatePresence>
            {isMenuOpen && (
              <motion.div
                id="mobile-menu"
                className="lg:hidden absolute top-full inset-x-0 mx-3 mt-2 p-4 bg-surface rounded-3xl border border-border shadow-xl flex flex-col"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              >
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setIsMenuOpen(false)}
                    className="px-4 py-3 rounded-[14px] font-medium text-dark active:bg-bg hover:bg-bg transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    {link.label}
                  </a>
                ))}
                <Link
                  href="/login"
                  className="mt-3 gradient-button bg-accent text-white text-center font-semibold px-5 py-3.5 rounded-[14px] active:scale-98 transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Sign in
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </MotionConfig>
      </nav>
    </header>
  );
};
