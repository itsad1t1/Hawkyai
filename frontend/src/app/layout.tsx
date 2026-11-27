import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Hawky Return Intelligence",
    template: "%s | Hawky Return Intelligence",
  },
  description: "Return intelligence for the Breltz Bags workspace.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
