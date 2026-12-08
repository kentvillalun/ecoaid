import { PortalAppearance } from "@/components/ui/PortalAppearance";
import ResidentLayoutClient from "./ResidentLayoutClient";

export default function ResidentLayout({ children }) {
  return (
    <PortalAppearance cookieName="resident_token">
      <ResidentLayoutClient>{children}</ResidentLayoutClient>
    </PortalAppearance>
  );
}
