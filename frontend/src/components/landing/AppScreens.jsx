"use client";

import { useRef } from "react";
import Image from "next/image";
import {
  animate,
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
  wrap,
} from "motion/react";
import { SCREENSHOTS } from "@/lib/landingContent";

const COPIES = [0, 1, 2];
const PIXELS_PER_SECOND = 35;

export const AppScreens = () => {
  const rowRef = useRef(null);
  const isHeld = useRef(false);
  const isInView = useInView(rowRef);
  const isReducedMotion = useReducedMotion();

  const x = useMotionValue(0);
  const rowX = useTransform(x, (value) =>
    rowRef.current ? wrap(-rowRef.current.offsetWidth / COPIES.length, 0, value) : 0,
  );

  useAnimationFrame((_, delta) => {
    if (isReducedMotion || !isInView || isHeld.current || x.isAnimating()) return;
    x.set(x.get() - (PIXELS_PER_SECOND * delta) / 1000);
  });

  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    isHeld.current = true;
    x.stop();
  };

  const handlePanEnd = (_, info) => {
    if (isReducedMotion) return;
    animate(x, 0, { type: "inertia", velocity: info.velocity.x });
  };

  const handleWheel = (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    x.stop();
    x.set(x.get() - e.deltaX);
  };

  return (
    <section className="pb-16 lg:pb-24">
      <h2 className="sr-only">Inside the app</h2>

      <motion.div
        className="overflow-hidden touch-pan-y select-none cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onLostPointerCapture={() => (isHeld.current = false)}
        onPan={(_, info) => x.set(x.get() + info.delta.x)}
        onPanEnd={handlePanEnd}
        onWheel={handleWheel}
      >
        <motion.div ref={rowRef} style={{ x: rowX }} className="flex w-max">
          {COPIES.map((copy) => (
            <ul
              key={copy}
              aria-hidden={copy > 0}
              className="flex gap-4 pr-4 lg:gap-6 lg:pr-6"
            >
              {SCREENSHOTS.map((shot) => (
                <li
                  key={shot.title}
                  className="relative w-52 md:w-65 lg:w-75 aspect-1290/2796 rounded-3xl overflow-hidden"
                >
                  <Image
                    src={shot.image}
                    alt={shot.title}
                    fill
                    sizes="300px"
                    draggable={false}
                  />
                </li>
              ))}
            </ul>
          ))}
        </motion.div>
      </motion.div>
    </section>
  );
};
