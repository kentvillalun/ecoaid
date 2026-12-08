import { PortalAppearance } from "@/components/ui/PortalAppearance";
import AdminLayoutClient from "./AdminLayoutClient";

export default function AdminLayout({ children }) {
  return (
    <PortalAppearance cookieName="admin_token">
      <AdminLayoutClient>{children}</AdminLayoutClient>
    </PortalAppearance>
  );
}
