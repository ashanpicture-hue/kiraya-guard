import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shared Case Acknowledgment",
  description: "Private landlord review and acknowledgment record for a Kiraya Guard case.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AckLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
