import Link from "next/link";
import { LogoWithName } from "@/components/branding/LogoWithName";
import { Reveal } from "./Reveal";

export const ClosingCard = () => {
  return (
    <section className="max-w-300 mx-auto px-6 py-16 lg:py-24">
      <Reveal className="gradient-card rounded-3xl px-6 py-16 flex flex-col items-center gap-6 text-center">
        <LogoWithName onDark logoSize="max-w-14" nameSize="text-4xl" className="justify-center" />
        <h2 className="font-baloo font-semibold text-white text-4xl lg:text-5xl text-balance">
          May basura ka?
          <br />
          May halaga &apos;yan. 
        </h2>
        <p className="text-lg text-accent-light text-balance">
          Create an account and request your first pickup.
        </p>
        <Link
          href="/signup"
          className="bg-white text-dark font-semibold px-6 py-3.5 rounded-[14px] active:scale-98 transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white transform hover:-translate-y-0.5 ease-out"
        >
          Create your account
        </Link>
      </Reveal>
    </section>
  );
};
