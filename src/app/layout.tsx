import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import localFont from "next/font/local";
import "./globals.css";
import { AmbientNetworkBackground } from "@/components/ambient-network-background";

const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--inter",
  display: "swap",
});
const fraunces = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-standard-normal.woff2",
      weight: "100 900",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-standard-italic.woff2",
      weight: "100 900",
      style: "italic",
    },
  ],
  variable: "--fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Leadline", template: "%s · Leadline" },
  description:
    "A CRM for freelancers with an AI assistant: contacts, a deal pipeline, notes and follow-ups, and AI that drafts, briefs and answers questions about your clients.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html className={`${inter.variable} ${fraunces.variable}`} lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <AmbientNetworkBackground />
          <TooltipProvider delayDuration={200}><div className="relative z-10">{children}</div></TooltipProvider>
          <Toaster position="bottom-center" richColors={false} closeButton />
        </ThemeProvider>
      </body>
    </html>
  );
}
