import { Reveal } from "./Reveal";
import { FAQ } from "@/lib/landingContent";

export const Faq = () => {
  return (
    <section id="faq" className="scroll-mt-18 px-6 py-16 lg:py-24">
      <Reveal>
        <h2 className="font-baloo font-semibold text-dark text-4xl lg:text-6xl text-center">
          Frequently asked
        </h2>
      </Reveal>

      <div className="mt-10 lg:mt-16 max-w-288 mx-auto grid lg:grid-cols-2 gap-4">
        {FAQ.map((item) => (
          <Reveal
            key={item.question}
            className={`bg-surface rounded-3xl p-6 lg:p-10 ${item.isWide ? "lg:col-span-2" : ""}`}
          >
            <h3 className="font-baloo font-semibold text-dark text-xl lg:text-2xl">
              {item.question}
            </h3>
            <p className="mt-3 lg:text-lg text-gray-600 text-pretty">{item.answer}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
};
