import type { Metadata } from "next";
import "../globals.css";

export const metadata: Metadata = {
  title: "Siavash Mohammadi",
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body><main id="main">{children}</main></body>
    </html>
  );
}
