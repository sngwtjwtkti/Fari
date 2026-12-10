// Ideas people can start from, grouped by where the thing lives. Each category lists what Fari typically handles for it.
export type Category = { slug: string; name: string; blurb: string; handles: string[]; ideas: string[] };

export const CATEGORIES: Category[] = [
  {
    slug: "pets", name: "Pets",
    blurb: "Feeders, fountains, doors and trackers that cope with paws, fur and the occasional chew.",
    handles: ["Food-safe plastics", "RFID and microchip readers", "Load cells for portions", "Chew-resistant cable routing"],
    ideas: [
      "A cat feeder that only opens for the cat whose turn it is",
      "A water fountain that tells my phone when it's below a quarter full",
      "A dog door that unlocks only for my dog's collar tag",
      "A treat dispenser I can trigger from work, with a camera",
      "A litter box sensor that logs how often each cat visits",
    ],
  },
  {
    slug: "home", name: "Home",
    blurb: "Small, quiet helpers for rooms you live in: they sit on a shelf, a wall or a door and just work.",
    handles: ["Mains-free battery designs", "Wall and adhesive mounts", "Low-power radios (BLE, Wi-Fi, Thread)", "Quiet motors"],
    ideas: [
      "A shelf clock that shows today's weather as a colour",
      "A door sensor that tells me if I left the balcony open",
      "A key hook that reminds me if I'm leaving without my keys",
      "A smart blind motor that clips onto my existing chain",
      "A fridge magnet that counts down to bin day",
    ],
  },
  {
    slug: "desk", name: "Desk",
    blurb: "Gadgets for the place you work: status signs, organisers, stands and the things that keep you focused.",
    handles: ["E-paper and LED displays", "USB-C power", "Weighted, non-slip bases", "Calendar and app integrations"],
    ideas: [
      "A door sign that shows if I'm in a meeting and lasts months per charge",
      "A focus timer cube: flip it to start a 25-minute block",
      "A monitor riser with a drawer and a wireless charger",
      "A cable tidy that weighs down and labels every cable",
      "A plant pot that drives itself into the sun and waters the plant",
    ],
  },
  {
    slug: "kids", name: "Kids",
    blurb: "Rounded, tough and safe: night lights, timers and toys built for small hands and early mornings.",
    handles: ["No small detachable parts", "Rounded edges and soft-touch finishes", "Low-voltage, sealed batteries", "Simple parent controls"],
    ideas: [
      "A bedside lamp that wakes my kid with a sunrise at 7",
      "A toothbrush timer that plays a song for two minutes",
      "A night light that turns green when it's okay to get up",
      "A screen-time token box: drop a token, get 30 minutes",
      "A wooden music box that records my voice",
    ],
  },
  {
    slug: "garden", name: "Garden",
    blurb: "Things that live outside and get rained on: watering, sensing, lighting and keeping critters out.",
    handles: ["Weatherproof enclosures (IP65+)", "Solar charging", "UV-stable plastics", "Soil and water sensors"],
    ideas: [
      "A solar soil sensor that texts me when the tomatoes need water",
      "A drip-watering valve that skips days when it rained",
      "A bird feeder that photographs every visitor",
      "A path light that only turns on when someone walks by",
      "A greenhouse vent that opens itself when it's too warm",
    ],
  },
  {
    slug: "kitchen", name: "Kitchen",
    blurb: "Tools for cooking and storing food, built from materials that are safe to touch what you eat.",
    handles: ["Food-contact materials", "Heat and dishwasher resistance", "Load cells and temperature probes", "Splash-proof electronics"],
    ideas: [
      "A coffee scale that tells me when to stop pouring",
      "A spice rack that reorders the spice I'm running low on",
      "A sourdough jar lid that tracks how much the starter has risen",
      "A meat thermometer that buzzes my phone when it's done",
      "A fridge drawer tag that reminds me when the leftovers turn",
    ],
  },
  {
    slug: "outdoors", name: "Outdoors",
    blurb: "Bikes, bags, camping and running: light, rugged and good on a battery for days.",
    handles: ["Vibration and drop testing", "Waterproof seals", "GPS and motion sensors", "Light, strong structures"],
    ideas: [
      "A bike rear light that brightens when I brake",
      "A tent lantern that charges my phone",
      "A luggage tag that tells me which carousel my bag is on",
      "A clip-on sensor that counts my climbing reps",
      "A dog-walk tracker that logs every walk to my phone",
    ],
  },
  {
    slug: "wearables", name: "Wearables",
    blurb: "Things you wear or carry every day, small enough to forget about until they're useful.",
    handles: ["Skin-safe materials", "Tiny batteries and wireless charging", "Haptics", "Sweat and splash resistance"],
    ideas: [
      "A ring that buzzes when I've been sitting for an hour",
      "A posture clip that nudges me when I slouch",
      "A keychain that finds my phone and my phone finds it",
      "A hat-clip light for running at night",
      "A bottle sleeve that reminds me to drink water",
    ],
  },
];

export const ALL_IDEAS = CATEGORIES.flatMap((c) => c.ideas.map((text) => ({ text, category: c.slug })));
