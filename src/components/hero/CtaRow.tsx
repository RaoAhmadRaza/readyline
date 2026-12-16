import { Sticker } from "./Sticker";

export const CtaRow = ({ href }: { href: string }) => (
  <div data-group="cta" className="cta-row">
    <div className="relative max-md:w-full">
      <div data-cta data-intro data-magnetic="12">
        <a href={href} className="pill pill-lg">
          <span className="relative">
            Try question 1{" "}
            <span aria-hidden="true" className="pill-arrow">
              →
            </span>
          </span>
        </a>
      </div>
      <Sticker />
    </div>
    <p data-trust data-intro className="hero-trust">
      No account · One payment · 14-day refund
    </p>
  </div>
);
