"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { TAGLINE } from "@/lib/landingContent";

const WORD_COUNT = TAGLINE.join(" ").split(" ").length;

// Goes from faded to full color during its own slice of the scroll.
// With reduced motion the class wins, so the word is never faded.
const Word = ({ word, index, progress }) => {
  const opacity = useTransform(
    progress,
    [index / WORD_COUNT, (index + 1) / WORD_COUNT],
    [0.3, 1],
  );

  return (
    <motion.span style={{ opacity }} className="motion-reduce:opacity-100!">
      {word}{" "}
    </motion.span>
  );
};

export const Tagline = () => {
  const textRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: textRef,
    offset: ["start 0.9", "end 0.55"],
  });

  let index = 0;

  return (
    <section className="px-6 py-24 lg:py-40">
      <p
        ref={textRef}
        className="font-baloo font-bold text-dark text-4xl lg:text-6xl leading-[1.1]! text-center"
      >
        {TAGLINE.map((line) => (
          <span key={line} className="block text-balance">
            {line.split(" ").map((word) => (
              <Word
                key={word}
                word={word}
                index={index++}
                progress={scrollYProgress}
              />
            ))}
          </span>
        ))}
      </p>
    </section>
  );
};
