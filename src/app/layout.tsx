import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FedHealth — Federated Learning Healthcare Simulation",
  description: "Privacy-preserving machine learning across hospital networks. A federated learning MVP for healthcare diabetes prediction.",
  openGraph: {
    title: "FedHealth — Federated Learning Healthcare Simulation",
    description: "Privacy-preserving machine learning across hospital networks.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="noise-bg">{children}</body>
    </html>
  );
}
