
import BarangayLayoutClient from "./BarangayLayoutClient";
import { PortalAppearance } from "@/components/ui/PortalAppearance";


export const metadata = {
  manifest: "/barangay-manifest.json",
  title: "Ecoaid",
  appleWebApp: {
    title: "Ecoaid"
  }

}

export default function BarangayLayout({ children }) {
  return (
    <PortalAppearance cookieName="barangay_token">
      <BarangayLayoutClient>{children}</BarangayLayoutClient>
    </PortalAppearance>
  );
}
