import Image from "next/image";
import { SCREENSHOTS } from "@/lib/landingContent";

// The row is drawn three times and slides left by exactly one copy, then
// restarts, so it never seems to end. The copies are hidden from screen readers.
// With reduced motion it is one still row that can be swiped.
const COPIES = [0, 1, 2];

export const AppScreens = () => {
  return (
    <section className="pb-16 lg:pb-24">
      <h2 className="sr-only">Inside the app</h2>

      <div className="overflow-hidden motion-reduce:overflow-x-auto">
        <div className="flex w-max motion-reduce:pl-6 motion-safe:animate-[app-screens_93s_linear_infinite]">
          {COPIES.map((copy) => (
            <ul
              key={copy}
              aria-hidden={copy > 0}
              className={`flex gap-4 pr-4 lg:gap-6 lg:pr-6 ${copy > 0 ? "motion-reduce:hidden" : ""}`}
            >
              {SCREENSHOTS.map((shot) => (
                <li
                  key={shot.title}
                  className="relative w-65 lg:w-75 aspect-1290/2796 rounded-3xl overflow-hidden"
                >
                  <Image src={shot.image} alt={shot.title} fill sizes="300px" />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
};
