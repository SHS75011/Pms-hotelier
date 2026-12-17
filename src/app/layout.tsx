import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { MobileBar, Sidebar } from "@/components/nav";
import { prisma } from "@/lib/db";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const serif = Playfair_Display({ subsets: ["latin"], variable: "--font-serif-display" });

export const metadata: Metadata = {
  title: { default: "PMS hôtelier", template: "%s · PMS hôtelier" },
  description: "Logiciel de gestion hôtelière pour boutique hôtel",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1c1917",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const hotel = await prisma.hotel.findFirst({ select: { name: true } });
  const hotelName = hotel?.name ?? "Mon hôtel";
  return (
    <html lang="fr" className={`${inter.variable} ${serif.variable}`}>
      <body className="font-sans">
        <Sidebar hotelName={hotelName} />
        <MobileBar hotelName={hotelName} />
        <main className="lg:pl-64 print:pl-0">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10 print:max-w-none print:p-0">{children}</div>
        </main>
      </body>
    </html>
  );
}
