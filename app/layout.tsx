import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/navbar"; 

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Configuración de visualización para móviles
export const viewport: Viewport = {
  themeColor: "#0f172a", // Color slate-900 para que combine con tu diseño
}

export const metadata: Metadata = {
  title: {
    default: "Tramites Visa Tijuana",
    template: "%s | Tramites Visa Tijuana"
  },
  description: "Plataforma para administración de trámites consulares y gestión de visas.",
  icons: {
    icon: [
      { url: "/logo.png" }, // Usará tu logo como favicon
      { url: "/logo.png", sizes: "32x32", type: "image/png" }
    ],
    apple: "/logo.png", // Para cuando guardan el sitio en el iPhone
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        {/* Navbar para navegación general */}
        <Navbar />

        <main className="flex-1">
          {children}
        </main>

        <footer className="py-8 text-center border-t border-slate-200 bg-white">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">
            &copy; {new Date().getFullYear()} Tramites Visa Tijuana - Sistema de Control Interno
          </p>
        </footer>
      </body>
    </html>
  );
}