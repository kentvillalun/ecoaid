// Staff who install from this login page get the barangay app, not the resident one
export const metadata = {
  manifest: "/barangay-manifest.json",
};

export default function BarangayAuthLayout({ children }) {
  return children;
}
