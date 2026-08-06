import "./globals.css";
import "./bootstrap-grid.css";
import NavbarTest from "./components/toolbarTry";
import { Funnel_Display, Geist } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { GoogleAnalytics } from "@next/third-parties/google";
import { ThemeProvider } from "./context/ThemeContext";
import { Analytics } from "@vercel/analytics/next";

export const funnel_display = Funnel_Display({
  subsets: ["latin"],
  variable: "--font-funnel-display",
  weight: ["300", "400", "500", "600", "700", "800"],
});

export const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  weight: ["300", "400", "500", "600", "700"],
});

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${funnel_display.variable} ${geist.variable}`}>
        {/* <ThemeProvider> */}
        <NavbarTest />
        {children}
        <Analytics />
        <SpeedInsights />
        {/* </ThemeProvider> */}
      </body>
      <GoogleAnalytics gaID="G-Z4SX9XDB1T" />
    </html>
  );
}
