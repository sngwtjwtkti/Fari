export type Plan = { id: string; name: string; price: number; per: string; designs: string; pitch: string; features: string[]; cta: string; featured?: boolean };

export const PLANS: Plan[] = [
  { id: "free", name: "Free", price: 0, per: "forever", designs: "Unlimited concepts", pitch: "See what Fari would make, and roughly what it would cost.",
    features: ["Unlimited ideas and concepts", "A price range for every concept", "Chat with Fari about any idea", "Open the example projects"], cta: "Start free" },
  { id: "maker", name: "Maker", price: 29, per: "month", designs: "3 full designs a month", pitch: "For your own ideas: a few real, tested designs a month.",
    features: ["Everything in Free", "3 full designs a month, every check run", "3D models, parts list and build sheet", "Firmware source code", "Order your thing made"], cta: "Choose Maker", featured: true },
  { id: "pro", name: "Pro", price: 99, per: "month", designs: "15 full designs a month", pitch: "For people who make things often, or sell what they make.",
    features: ["Everything in Maker", "15 full designs a month", "Priority in the design queue", "Volume pricing for 10 to 1,000 units", "Manufacturing files for any factory"], cta: "Choose Pro" },
  { id: "studio", name: "Studio", price: 499, per: "month", designs: "80 full designs a month", pitch: "For product teams, studios and small hardware companies.",
    features: ["Everything in Pro", "80 full designs a month", "Up to 5 team members", "Shared projects and comments", "A named person on our team"], cta: "Choose Studio" },
];

export const EXTRA_DESIGN = 15;

export const COMPARE: { row: string; values: (string | boolean)[] }[] = [
  { row: "Concepts and price ranges", values: ["Unlimited", "Unlimited", "Unlimited", "Unlimited"] },
  { row: "Full designs a month", values: ["None", "3", "15", "80"] },
  { row: "Extra designs", values: [false, "$15 each", "$15 each", "$15 each"] },
  { row: "Structural, fit and electrical checks", values: [false, true, true, true] },
  { row: "Firmware run in simulation", values: [false, true, true, true] },
  { row: "3D models (STEP, STL) and renders", values: [false, true, true, true] },
  { row: "Parts list with live prices", values: [false, true, true, true] },
  { row: "Firmware source code", values: [false, true, true, true] },
  { row: "Order single units", values: [false, true, true, true] },
  { row: "Volume pricing (10 to 1,000 units)", values: [false, false, true, true] },
  { row: "Priority design queue", values: [false, false, true, true] },
  { row: "Team members", values: ["1", "1", "1", "Up to 5"] },
  { row: "Support", values: ["Help center", "Email", "Email, faster", "Named contact"] },
];
