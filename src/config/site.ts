// Site-wide settings. Change names, links and contact details here.

export const siteConfig = {
  name: "AutoNest",
  tagline: "Pakistan's trusted marketplace to buy and sell cars",
  description:
    "Buy and sell new and used cars across Pakistan. Every advertisement is checked by our team before it goes live.",

  /**
   * Hero photo shown behind the homepage search. Put the file in
   * public/images/ and set the path here, e.g. "/images/hero.jpg".
   * When empty, the hero uses the navy and amber design instead.
   */
  heroImage: null as string | null,
  heroImageAlt: "",

  /** Business contact details. Leave empty until they are real. */
  contact: {
    email: "",
    phone: "+92 336 3217758",
    whatsapp: "+92 336 3217758",
    address: "",
    hours: "",
  },
};

export const mainNav = [
  { label: "Buy Cars", href: "/cars" },
  { label: "Sell Your Car", href: "/sell" },
  { label: "Packages", href: "/packages" },
  { label: "Support", href: "/contact" },
];

export const footerNav = [
  {
    title: "Marketplace",
    links: [
      { label: "Buy cars", href: "/cars" },
      { label: "New cars", href: "/cars?condition=new" },
      { label: "Used cars", href: "/cars?condition=used" },
      { label: "Sell your car", href: "/sell" },
      { label: "Contact packages", href: "/packages" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", href: "/about" },
      { label: "Contact us", href: "/contact" },
      { label: "Report fraud", href: "/contact?topic=fraud" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy policy", href: "/privacy" },
      { label: "Terms and conditions", href: "/terms" },
      { label: "Refund policy", href: "/refund-policy" },
    ],
  },
];

/** Budget ranges in PKR, used on the homepage and in filters. */
export const budgetRanges = [
  { label: "Under 15 lacs", min: undefined, max: 1_500_000 },
  { label: "15 – 30 lacs", min: 1_500_000, max: 3_000_000 },
  { label: "30 – 50 lacs", min: 3_000_000, max: 5_000_000 },
  { label: "50 lacs – 1 crore", min: 5_000_000, max: 10_000_000 },
  { label: "Above 1 crore", min: 10_000_000, max: undefined },
] as const;
