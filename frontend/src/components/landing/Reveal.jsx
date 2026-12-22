"use client";

import { MotionConfig, motion } from "motion/react";

// Rises from below, grows from 95% and fades in once, when it scrolls into view.
// Reduced motion keeps the fade and drops the movement.
export const Reveal = ({ children, className = "" }) => {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className={className}
        initial={{ opacity: 0, y: 48, scale: 0.95 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, margin: "0px 0px -80px" }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
};
