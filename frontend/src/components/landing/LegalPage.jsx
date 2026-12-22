import { LandingNav } from "./LandingNav";
import { LandingFooter } from "./LandingFooter";

// Public Terms and Privacy pages. content: { title, lastUpdated, intro, sections },
// see lib/termsContent.js
export const LegalPage = ({ content }) => {
  return (
    <div className="light-only min-h-dvh flex flex-col bg-bg text-text-primary font-(family-name:--font-geist-sans)">
      <LandingNav />
      <main className="flex-1 w-full max-w-200 mx-auto px-6 py-12 lg:py-20">
        <h1 className="font-baloo font-semibold text-dark text-4xl lg:text-5xl text-balance">
          {content.title}
        </h1>
        <p className="mt-2 text-gray-600">Last updated: {content.lastUpdated}</p>

        <article className="mt-8 lg:mt-12 bg-surface rounded-3xl p-6 lg:p-12 flex flex-col gap-10 text-gray-600 leading-relaxed">
          <p>{content.intro}</p>
          {content.sections.map((section) => (
            <section key={section.heading} className="flex flex-col gap-3">
              <h2 className="font-baloo font-semibold text-dark text-xl lg:text-2xl">
                {section.heading}
              </h2>
              {section.blocks.map((block, i) =>
                block.type === "ul" ? (
                  <ul
                    key={i}
                    className="list-disc marker:text-accent pl-5 flex flex-col gap-2"
                  >
                    {block.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p key={i}>{block.text}</p>
                ),
              )}
            </section>
          ))}
        </article>
      </main>
      <LandingFooter />
    </div>
  );
};
