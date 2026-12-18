import { faqJsonLd } from "@/data/faq";
import { Faq } from "./Faq";

export const FaqSection = () => (
  <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqJsonLd() }} />
    <Faq />
  </>
);
