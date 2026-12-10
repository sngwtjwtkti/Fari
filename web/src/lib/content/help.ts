export type QA = { q: string; a: string };
export type HelpGroup = { slug: string; name: string; items: QA[] };

export const HELP: HelpGroup[] = [
  {
    slug: "start", name: "Getting started",
    items: [
      { q: "What can I make on Fari?", a: "Almost any physical product you can hold: gadgets, home helpers, pet gear, kids' things, tools, enclosures, and things with electronics, sensors, motors and batteries. A few things are off limits for safety reasons; see the Acceptable Use Policy." },
      { q: "Do I need any engineering or design skills?", a: "No. You describe what you want in plain words. Fari does the mechanical design, the circuit, the firmware and the testing, and explains every decision in plain language." },
      { q: "How much detail do I need to give?", a: "One sentence is enough to start. Fari tells you what it assumed, and you can correct anything. Details like where the thing lives, how it's powered and what it must never do make the first design closer to what you imagined." },
      { q: "How long does a design take?", a: "A concept usually comes back in a minute or two. A full design with every check run usually takes from under an hour to a few hours, depending on how complex the thing is. You can close the page; Fari keeps working and the project updates when it's done." },
      { q: "Can I try Fari for free?", a: "Yes. The free plan lets you describe ideas and get concepts with a price range. Full designs, testing and build sheets are part of the paid plans." },
    ],
  },
  {
    slug: "design", name: "Designs and testing",
    items: [
      { q: "What does 'proven' mean?", a: "It means the design passed every check Fari runs: structural strength with at least a 2× safety factor, fit between all parts, electrical design rules, battery life, the real firmware running in simulation, and manufacturability. You see every result." },
      { q: "Is a simulation as good as a real prototype?", a: "It's different. A simulation can test a design in thousands of situations a prototype would never see, which catches most problems before anything is made. Your first real unit is still the final check, and we recommend ordering one before ordering many." },
      { q: "Can I change a design after it's done?", a: "Yes. Just tell Fari what to change. It updates the design and runs every check again before showing you the new version, so a change can never quietly break something else." },
      { q: "What files do I get?", a: "Depending on the design: 3D models (STEP and STL), renders, a parts list with suppliers and prices, circuit files, firmware source code, test results and a build sheet that explains how it goes together." },
      { q: "What if Fari can't make my idea work?", a: "It tells you why, plainly, and what it would change to make it possible, like a bigger battery, a different sensor, or a simpler version of the feature. It won't show you a design that didn't pass." },
    ],
  },
  {
    slug: "orders", name: "Ordering and shipping",
    items: [
      { q: "How is the price of a made thing worked out?", a: "Fari prices every part from real suppliers, adds manufacturing and assembly, and shows one total, including shipping, before you pay. The price on your build sheet is the price you pay." },
      { q: "Can I order just one?", a: "Yes. Single units are usually made with 3D printing and hand assembly. Larger quantities can switch to processes like injection moulding, and Fari tells you the quantity where that becomes cheaper." },
      { q: "Where do you ship?", a: "We're starting with the United States, the United Kingdom, the European Union and Israel, and adding more countries over time. You'll see whether we ship to you before you pay." },
      { q: "How long does making take?", a: "It depends on the parts and the process. Your quote shows an estimated ship date before you order. Single printed units are typically the fastest." },
      { q: "What if my thing arrives broken or doesn't work?", a: "Tell us within 30 days of delivery. If it doesn't match the design you approved, or arrives damaged, we'll repair, replace or refund it. See the Orders, Shipping and Returns policy for details." },
    ],
  },
  {
    slug: "billing", name: "Plans and billing",
    items: [
      { q: "What's included in each plan?", a: "Every plan includes unlimited concepts. Maker includes 3 full designs a month, Pro includes 15 and Studio includes 80. You can buy extra designs any time. See the Pricing page for the full comparison." },
      { q: "What counts as a design?", a: "A design is one complete, tested version of your thing: CAD, circuit, firmware and every check. Small changes to a design you already have, like a colour or a dimension, don't use up a new design." },
      { q: "Can I cancel any time?", a: "Yes. Cancel from your account and your plan stays active until the end of the period you paid for. Your projects and files stay yours." },
      { q: "Do unused designs roll over?", a: "No, designs reset each month. If you need more one month, you can buy extra designs without changing your plan." },
    ],
  },
  {
    slug: "ownership", name: "Ownership and privacy",
    items: [
      { q: "Who owns my design?", a: "You do. The designs, files and firmware Fari makes for you are yours to use, sell or make anywhere. See the Terms of Service for the details." },
      { q: "Is my idea kept private?", a: "Yes. Your projects are visible only to you unless you choose to share them. We don't publish or sell your ideas, and we don't use your private projects to advertise Fari." },
      { q: "Can I take my design to another manufacturer?", a: "Yes. Download your files and build sheet and have it made anywhere you like." },
      { q: "How do I delete my account?", a: "Go to Account settings and choose Delete account. Your account, projects and files are removed. Some records, like completed orders, are kept as long as the law requires." },
    ],
  },
];

export const CHANGELOG = [
  { date: "2026-12-10", title: "Accounts, a help center and a whole lot more site", items: [
    "Sign up with a password, or sign in with a one-time email link.",
    "Reset a forgotten password and manage your name, email and password from Account settings.",
    "Delete your account and everything in it from Account settings.",
    "New pages: Pricing, How it works, Explore, Blog, Help center, About, Contact and our policies.",
  ] },
  { date: "2026-12-10", title: "Faster pages, everywhere", items: [
    "Fari now runs on a global network, so pages load from a server near you.",
  ] },
  { date: "2026-12-09", title: "Smarter, steadier designing", items: [
    "Fari's designer runs on a stronger model and searches the web for real part prices while it works.",
    "If a step fails, Fari retries it on its own. If it fails three times, a person on the team takes over and you get a message saying so.",
  ] },
  { date: "2026-12-07", title: "A new look", items: [
    "Redesigned home page with a live 3D model, real test runs and ideas to start from.",
    "A new project workspace: chat on the left, the design in the middle, proof, parts and build sheet on the right.",
  ] },
];
