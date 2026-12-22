import Link from "next/link";
import { HeroPhone } from "./HeroPhone";
import { HERO_TEXT } from "@/lib/landingContent";

export const Hero = () => {
  return (
    <section>
      <div className="max-w-300 mx-auto px-6 pt-10 pb-12 lg:pt-12 flex flex-col lg:flex-row items-center lg:justify-between gap-14">
        <div className="w-full lg:max-w-170 flex flex-col items-start gap-6">
          <h1 className="font-baloo font-bold text-dark text-6xl sm:text-8xl leading-[1.05]! tracking-tight">
            Basura mo,
            <br />
            <span className="text-accent">May halaga</span>
          </h1>
          <p className="max-w-140 text-lg lg:text-xl text-gray-600 text-pretty">
            {HERO_TEXT}
          </p>
          <div className="w-full flex flex-col sm:flex-row gap-3 sm:gap-4 text-center font-semibold">
            <Link
              href="/signup"
              className="gradient-button bg-accent text-white px-6 py-3.5 rounded-[14px] hover:opacity-90 active:scale-98 transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ease-out transform hover:-translate-y-0.5"
            >
              Create your account
            </Link>
            <a
              href="#how-it-works"
              className="bg-surface text-dark border border-border px-6 py-3.5 rounded-[14px] hover:bg-gray-50 active:scale-98 transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ease-out transform hover:-translate-y-0.5"
            >
              See how it works
            </a>
          </div>
        </div>

        <div className="lg:mr-24">
          <HeroPhone />
        </div>
      </div>
    </section>
  );
};
