import { PortalAppearance } from "@/components/ui/PortalAppearance";
import AdminLayoutClient from "./AdminLayoutClient";

export const metadata = {
  manifest: "/admin-manifest.json",
  title: "Ecoaid",
  appleWebApp: {
    title: "Ecoaid"
  }

}

export default function AdminLayout({ children }) {
  return (
    <PortalAppearance cookieName="admin_token">
      <AdminLayoutClient>{children}</AdminLayoutClient>
    </PortalAppearance>
  );
}
