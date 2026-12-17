import { Explained } from "@/components/explained/Explained";
import { Hero } from "@/components/hero/Hero";
import { MockSection } from "@/components/mock/MockSection";
import { CodeReadingSection } from "@/components/reading/CodeReadingSection";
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
        <MockSection />
        {/* TEMPORARY: gives the hero's "See the four rules" link a target and the page something to scroll to. Replace with the real section. */}
        <section id="rules" className="grid min-h-svh place-items-center p-10 text-slate">
          Placeholder: the four rules section goes here.
        </section>
      </main>
    </SmoothScroll>
  );
}
