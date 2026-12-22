// Staff who install from this login page get the admin app, not the resident one
export const metadata = {
  manifest: "/admin-manifest.json",
};

export default function AdminAuthLayout({ children }) {
  return children;
}
