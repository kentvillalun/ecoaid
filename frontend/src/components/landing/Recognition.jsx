import Image from "next/image";
import { Reveal } from "./Reveal";

export const Recognition = () => {
  return (
    <section className="max-w-300 mx-auto px-6 py-16 lg:py-24">
      <Reveal className="flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-24">
        <div className="w-full lg:max-w-120 flex flex-col gap-6">
          <h2 className="font-baloo font-semibold text-dark text-4xl lg:text-5xl">
            Point, shoot,
            <br />
            know your material
          </h2>
          <p className="text-lg text-gray-600 text-pretty">
            Image recognition suggests what you are holding. You confirm it
            before sending.
          </p>
        </div>
        <div className="relative w-60 lg:w-70 shrink-0">
          <Image
            src="/landing/phone-snap.webp"
            alt="Photo of plastic bottles in the Ecoaid camera screen"
            width={800}
            height={1630}
          />
          <Image
            src="/landing/card-photo-result.webp"
            alt="Suggested result: Plastics, Plastic Bottles (PET), 80 pieces"
            width={800}
            height={523}
            className="absolute bottom-[14%] -left-10 lg:-left-20 w-full rounded-2xl shadow-xl"
          />
        </div>
      </Reveal>
    </section>
  );
};
