import Image from "next/image";
import { Reveal } from "./Reveal";
import { STEPS } from "@/lib/landingContent";

// Card widths on desktop: 2 + 4, then 3 + 3 of 6 columns
const SPANS = ["lg:col-span-2", "lg:col-span-4", "lg:col-span-3", "lg:col-span-3"];

export const HowItWorks = () => {
  return (
    <section id="how-it-works" className="scroll-mt-18 px-6 py-16 lg:py-24">
      <Reveal>
        <h2 className="font-baloo font-semibold text-dark text-4xl lg:text-5xl text-center">
          How it works
        </h2>
      </Reveal>

      <ol className="mt-10 lg:mt-12 max-w-288 mx-auto grid lg:grid-cols-6 gap-4">
        {STEPS.map((step, i) => (
          <li key={step.title} className={SPANS[i]}>
            <Reveal
              className={`relative h-full rounded-3xl overflow-hidden p-6 lg:p-10 flex flex-col justify-between gap-8 ${step.isGreen ? "gradient-button lg:min-h-110" : "bg-surface lg:min-h-80"}`}
            >
              <div className={step.isGreen ? "lg:max-w-80" : "max-w-90"}>
                <span
                  className={`w-12 h-12 rounded-[14px] flex items-center justify-center font-baloo font-bold text-2xl ${step.isGreen ? "bg-surface text-accent" : "gradient-button text-white"}`}
                >
                  {i + 1}
                </span>
                <h3
                  className={`mt-3 font-baloo font-semibold text-3xl ${step.isGreen ? "text-white" : "text-dark"}`}
                >
                  {step.title}
                </h3>
                <p
                  className={`mt-2 text-lg text-pretty ${step.isGreen ? "text-accent-light" : "text-gray-600"}`}
                >
                  {step.text}
                </p>
              </div>

              <ul className={`flex flex-wrap gap-2 ${step.isGreen ? "lg:max-w-80" : ""}`}>
                {step.tags.map((tag) => (
                  <li
                    key={tag.label}
                    className={`px-4 py-2 rounded-full font-semibold text-dark flex items-center gap-2 ${step.isGreen ? "bg-surface" : "bg-bg"}`}
                  >
                    {tag.dot && <span className={`w-2.5 h-2.5 rounded-full ${tag.dot}`} />}
                    {tag.label}
                  </li>
                ))}
              </ul>

              {/* the phone runs off the bottom of the card */}
              {step.image && (
                <Image
                  src={step.image}
                  alt="Pickup requests and their status"
                  width={800}
                  height={1630}
                  className="w-55 mx-auto -mb-44 lg:absolute lg:top-12 lg:right-14 lg:w-60 lg:mb-0"
                />
              )}
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
};
