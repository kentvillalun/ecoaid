import Image from "next/image";

export const LogoWithName = ({ nameSize = "text-xl", logoSize = "max-w-10", className = '', onDark = false }) => {
  return (
    <div className={`${className} flex flex-row w-full items-center gap-2`}>
      <div className={`${logoSize} relative w-full aspect-square`}>
        <Image
          src="/brand/ecoaid-icon.svg"
          alt="EcoAid logo"
          fill
          priority
        />
      </div>
      <p className={`font-baloo ${nameSize} ${onDark ? "text-white" : "text-dark"} font-semibold leading-none`}>
        ecoaid
      </p>
    </div>
  );
};
