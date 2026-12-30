"use client";

import { useEffect } from "react";
import { removeFromCart, useCart } from "@/components/cart/cartStore";

/** What was just bought leaves the cart on this device. */
export function ClearCart({ exams }: { exams: string[] }) {
  const { has } = useCart();
  const left = exams.find(has);
  useEffect(() => {
    if (left) removeFromCart(left);
  }, [left]);
  return null;
}
