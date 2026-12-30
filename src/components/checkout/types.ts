/** Amounts are whole cents everywhere: $25.20 is 2520. */
export type OrderItem = { slug: string; name: string; cents: number };

export type Quote = {
  items: OrderItem[];
  /** Two letters, e.g. "AE". */
  country: string;
  tax: { name: string; cents: number };
  totalCents: number;
  currency: string;
};

export type Company = { name: string; address: string; taxNumber: string };
export type Country = { code: string; name: string };

/** What the learner had filled in when they left for the payment page. */
export type Draft = { country: string | null; company: Company | null; isTicked: boolean };

export type Receipt = {
  /** "RL-2027-0001", also its address. */
  id: string;
  /** ISO dates. */
  date: string;
  buyer: { name: string | null; email: string; country: string; company: Company | null };
  items: (OrderItem & { until: string })[];
  tax: Quote["tax"];
  totalCents: number;
  currency: string;
};
