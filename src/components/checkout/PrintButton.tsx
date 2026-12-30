"use client";

export const PrintButton = () => (
  <button type="button" className="checkout-button checkout-print" onClick={() => window.print()}>
    Print or save as PDF
  </button>
);
