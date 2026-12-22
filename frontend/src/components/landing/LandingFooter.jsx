import Link from "next/link";
import { LogoWithName } from "@/components/branding/LogoWithName";

const linkClass = "py-2 hover:text-white transition-colors duration-300";

export const LandingFooter = () => {
  return (
    <footer className="gradient-card text-sm text-accent-light">
      <div className="max-w-300 mx-auto px-6 py-12 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <LogoWithName onDark nameSize="text-2xl" className="max-w-34" />
          <div className="flex flex-wrap gap-x-6 font-medium">
            <Link href="/terms" className={linkClass}>
              Terms
            </Link>
            <Link href="/privacy" className={linkClass}>
              Privacy Policy
            </Link>
            <Link href="/barangay/login" className={linkClass}>
              Staff sign in
            </Link>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row justify-between gap-2">
          <p>&copy; 2026 Ecoaid. All rights reserved.</p>
          <p>Built by Kent Villalun and team for a capstone project</p>
        </div>
      </div>
    </footer>
  );
};
