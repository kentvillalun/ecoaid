import { Reveal } from "./Reveal";
import { CONTACT_EMAIL } from "@/lib/landingContent";

const MAIL_LINK = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Ecoaid for our barangay")}`;

export const PartnerCard = () => {
  return (
    <section
      id="partner"
      className="scroll-mt-18 max-w-300 mx-auto px-6 pt-16 lg:pt-24"
    >
      <Reveal className="bg-surface rounded-3xl p-6 py-10 lg:p-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="lg:max-w-140 flex flex-col gap-4">
          <h2 className="font-baloo font-semibold text-dark text-4xl lg:text-5xl text-balance">
            Bring Ecoaid to your barangay
          </h2>
          <p className="text-lg text-gray-600 text-pretty">
            We set up your barangay, sitios and staff accounts. Email us and
            we&apos;ll show you how it works.
          </p>
        </div>
        <a
          href={MAIL_LINK}
          className="gradient-button bg-accent text-white text-center font-semibold px-6 py-3.5 rounded-[14px] hover:opacity-90 active:scale-98 transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ease-out transform hover:-translate-y-0.5"
        >
          Email us
        </a>
      </Reveal>
    </section>
  );
};
