import { Explained } from "@/components/explained/Explained";
import { FaqSection } from "@/components/faq/FaqSection";
import { Hero } from "@/components/hero/Hero";
import { HomeBentoSection } from "@/components/home/HomeBentoSection";
import { MockSection } from "@/components/mock/MockSection";
import { CodeReadingSection } from "@/components/reading/CodeReadingSection";
import { RulesSection } from "@/components/rules/RulesSection";
import { SeeItWorkSection } from "@/components/see-it-work/SeeItWorkSection";
import { SmoothScroll } from "@/components/SmoothScroll";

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
        <FaqSection />
      </main>
    </SmoothScroll>
  );
}
