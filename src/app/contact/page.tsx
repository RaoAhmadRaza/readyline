import type { Metadata } from "next";
import { CONTACT_SEO, ContactPage } from "@/components/contact/ContactPage";
import { SITE_URL } from "@/data/examCards";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: CONTACT_SEO.title,
  description: CONTACT_SEO.description,
  alternates: { canonical: "/contact" },
  openGraph: { title: CONTACT_SEO.title, description: CONTACT_SEO.description, url: "/contact" },
};

export default function Page() {
  return <ContactPage />;
}
