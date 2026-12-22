import { LogoWithName } from "@/components/branding/LogoWithName";

export const DesktopGuard = () => {
  return (
    <main className="hidden lg:flex h-svh w-full items-center justify-center bg-dark">
      <div className="text-center flex flex-col items-center gap-4">
        <LogoWithName
          onDark
          logoSize="max-w-16"
          nameSize="text-5xl"
          className="justify-center"
        />
        <div>
          <p className="text-lg font-semibold text-white">
            Designed for Mobile
          </p>
          <p className="text-sm text-white mt-1 max-w-xs">
            Ecoaid's resident experience is optimized for mobile and tablet
            devices. For the best experience, please open this page on your
            phone or tablet.
          </p>
        </div>
        {/* QR code placeholder — optional for later */}
      </div>
    </main>
  );
};
