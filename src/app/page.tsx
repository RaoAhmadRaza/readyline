import { CartDrawer } from "@/components/cart/CartDrawer";
import { Explained } from "@/components/explained/Explained";
import { FaqSection } from "@/components/faq/FaqSection";
import { FinalCtaSection } from "@/components/final/FinalCtaSection";
import { Footer } from "@/components/final/Footer";
import { Hero } from "@/components/hero/Hero";
import { HomeBentoSection } from "@/components/home/HomeBentoSection";
import { MockSection } from "@/components/mock/MockSection";
import { CodeReadingSection } from "@/components/reading/CodeReadingSection";
import { RulesSection } from "@/components/rules/RulesSection";
import { SeeItWorkSection } from "@/components/see-it-work/SeeItWorkSection";
import { ShopSection } from "@/components/shop/ShopSection";
import { SmoothScroll } from "@/components/SmoothScroll";
import { TrustSection } from "@/components/trust/TrustSection";

export default function Home() {
  return (
    <SmoothScroll>
      <main>
        <Hero />
        <Explained />
        <CodeReadingSection />
        <SeeItWorkSection />
        <RulesSection />
        <HomeBentoSection />
        <MockSection />
        <TrustSection />
        <ShopSection />
        <FaqSection />
        <FinalCtaSection />
      </main>
      <Footer />
      <CartDrawer />
    </SmoothScroll>
  );
}
