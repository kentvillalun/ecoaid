import { Geist, Geist_Mono, Baloo_2 } from "next/font/google";
import "./globals.css";
import { appearanceScript } from "@/lib/appearance";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const baloo = Baloo_2({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-baloo',
});


export const metadata = {
  title: "EcoAid",
  description: "EcoAid is a barangay waste management system that allows residents to contribute recyclable materials and enables the barangay to manage collections, track inventory, run redemption programs, and monitor finances.",
  appleWebApp: {
    title: "EcoAid"
  },
  
};

export const viewport = {
  userScalable: false,
  viewport: "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no",
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="simulator-touch" translate="no" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${baloo.variable} antialiased overflow-auto`}
      >
        {/* before login there is no saved choice: follow the device */}
        <script dangerouslySetInnerHTML={{ __html: appearanceScript() }} />
        {children}
      </body>
    </html>
  );
}
