"use client"; // needed to read HOW_IT_WORKS_VIDEO_ID from a client file

import {
  HOW_IT_WORKS_VIDEO_ID,
  HowItWorksVideo,
} from "@/components/tutorial/HowItWorksVideo";
import { Reveal } from "./Reveal";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";

export const VideoCard = () => {
  return (
    <section className="px-6 pt-16 lg:pt-24">
      <Reveal className="max-w-6xl mx-auto bg-surface rounded-4xl p-6 lg:p-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8 lg:gap-12">
        <div className="lg:max-w-100 flex flex-col items-start gap-4">
          <h2 className="font-baloo font-semibold text-dark text-4xl lg:text-5xl">
            See Ecoaid
            <br />
            in 54 seconds
          </h2>
          <p className="text-lg text-gray-600 text-pretty">
            A short walkthrough of the app. Take a photo of your recyclables,
            request a pickup, and watch every kilo get recorded.
          </p>
          <a
            href={`https://www.youtube.com/watch?v=${HOW_IT_WORKS_VIDEO_ID}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 py-2 flex items-center gap-1 font-medium text-sm text-accent hover:text-accent-hover transition-colors duration-300 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
           
           <span>Watch on YouTube</span>
           <ArrowUpRightIcon className="w-2.5 stroke-2"/>
          </a>
        </div>
        <div className="w-full lg:w-160">
          <HowItWorksVideo isLarge />
        </div>
      </Reveal>
    </section>
  );
};
