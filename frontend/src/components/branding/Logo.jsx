import Image from "next/image";

export const Logo = () => {
  return (
    <div className="max-w-10 relative w-full aspect-square">
      <Image
        src="/brand/ecoaid-icon.svg"
        alt="Ecoaid logo"
        fill
        priority
      />
    </div>
  );
};
