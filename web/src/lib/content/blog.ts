export type Post = { slug: string; title: string; dek: string; date: string; tag: string; art: string; body: string };

export const POSTS: Post[] = [
  {
    slug: "how-fari-proves-a-design",
    title: "How Fari proves a design before anything is made",
    dek: "Every design runs a gauntlet of checks before you see a price. Here's what's in it, and why a design that fails never reaches you.",
    date: "2026-12-08", tag: "Engineering", art: "desk",
    body: `Most hardware fails in a boring way. A bracket is a millimetre too thin, a battery is a little too small, a motor runs a little too hot. None of it shows up in a nice render. All of it shows up three months later, when someone has already paid for a factory run.

Fari's answer is simple: **nothing reaches you until it has been checked**, and the checks are the same ones an engineering team would run, done every time instead of when there's budget for it.

## The gates

Every design passes through a fixed set of gates. If any gate fails, Fari changes the design and runs all of them again.

- **Structure.** Every load-bearing part is meshed and solved with finite-element analysis. Fari asks for a safety factor of at least 2: the part must survive twice the worst load it should ever see.
- **Fit.** Every part is placed in the assembly and checked for collisions, so a lid really closes and a screw really reaches its boss.
- **Electrical.** The circuit is checked against design rules: voltages in range, nothing left floating, every pin used the way its datasheet allows.
- **Power.** Fari models how much current each part draws in each state and works out real battery life, not the best case.
- **Firmware.** The actual code that will ship is compiled and run inside a simulated version of the product's world.
- **Making.** Every part is checked against the process that will make it: wall thickness for moulding, overhangs for printing, bend radius for sheet metal.

## Why simulation, not a prototype

A prototype tells you that one copy worked once. A simulation can try a thousand situations in an afternoon. When we built Sunseeker, a plant pot that drives itself into the sun, its firmware drove a simulated robot across a thousand desks of random sizes. It never went over an edge. The closest call was 4.4 mm.

You still get to hold a real one before ordering many. But by the time you do, the boring failures have already been found.

## What you see

You see every gate and what it found, in plain words: "Strength: 32.9× safety factor, needs 2×." If a gate is borderline, Fari says so and tells you what it would change. That's the point: you shouldn't have to trust a design, you should be able to read why it works.`,
  },
  {
    slug: "sunseeker-one-sentence-to-build-sheet",
    title: "Sunseeker: from one sentence to a build sheet",
    dek: "A plant pot that drives itself into the sun and waters the plant. The whole story of the first thing designed on Fari.",
    date: "2026-12-01", tag: "Made on Fari", art: "garden",
    body: `It started with one sentence: *a self-driving plant pot that drives to the sunniest spot on my desk, waters the plant when the soil is dry, and never falls off.*

That sentence hides a lot of engineering. A robot that moves on a desk needs to know where the edge is. A pot that waters itself needs a tank, a pump and a soil sensor. And "never falls off" is a promise you can only keep if you test it.

## The concept

Fari came back first with a plan: a round base that reads the light from four sides and climbs toward the brightest spot, eight edge sensors so it never drives off, a 480 ml water ring with a small pump, and a soil sensor in the pot. It said what it had assumed (a 12 cm pot and a normal desk) and asked to be told if either was wrong.

## The design

Then came the real design: 16 lines on the parts list, with the body, tank and bezel printed and everything else bought off the shelf. An ESP32-S3 controller, two 100:1 gearmotors, a small water pump, a 2500 mAh battery with a fuel gauge, and a water ring good for eight waterings of 60 ml.

## The proof

Then the checks. The chassis holds a full tank and plant with a safety factor of 32.9. The battery lasts 44.9 days on average between charges. Between checks the electronics sleep at 136 microamps. And in a thousand simulated desks, from 60 × 78 cm to 159 × 54 cm, the firmware never let it fall.

## The build sheet

At the end, Fari produced a build sheet: every part, where it comes from, what it costs, and how it goes together. The parts priced out at $231.84 for a single unit. That's the number before any volume discount, and it's where every Fari project ends: a real thing, a real price, and a list of reasons to believe it works.

You can open the whole project and look around: it's the example project on the site.`,
  },
  {
    slug: "how-to-describe-your-idea",
    title: "How to describe your idea so Fari gets it right",
    dek: "One sentence is enough to start. A few extra details make the first design much closer to what you imagined.",
    date: "2026-11-24", tag: "Guides", art: "home",
    body: `You don't need a spec to start on Fari. "A lamp that wakes my kid up with a sunrise" is a perfectly good first message. Fari fills in the gaps and tells you what it assumed.

But if you already have opinions, saying them early saves a round of changes. Here are the details that matter most.

## Where it lives

Indoors or outdoors? On a desk, a wall, a bike? "It goes on the fridge" tells Fari about magnets, size and splashes all at once.

## How it gets power

Plugged in, batteries, or solar? If it's batteries, how long should it last between charges? "A month" and "a year" are very different designs.

## Who uses it

A thing for a five-year-old needs rounded edges and no small parts. A thing for a workshop can be tougher and plainer. A thing for a cat needs to survive a cat.

## What it must never do

This is the most useful sentence you can write. "It must never fall off the desk." "It must never open for the wrong cat." Fari turns these into tests, and a design isn't finished until it passes them.

## What you'd pay

If you have a price in mind, say it. Fari will tell you whether it's realistic and what it would change to get there, like fewer parts, a cheaper sensor or a simpler enclosure.

## What to leave out

You don't need to name parts, materials or dimensions unless you care about them. Fari picks parts you can actually buy, at prices it can check. If it picks something you don't like, just say so.`,
  },
  {
    slug: "what-is-a-safety-factor",
    title: "What a safety factor is, and why we ask for 2×",
    dek: "The one number that tells you whether a part will hold, explained without the maths.",
    date: "2026-11-17", tag: "Engineering", art: "kitchen",
    body: `When Fari tells you a part has a safety factor of 3.4, it means the part could take 3.4 times the heaviest load it should ever see before it starts to give.

## Where the number comes from

Fari works out the worst realistic load: the full tank, the heavy plant, the kid who leans on it. Then it simulates the part under that load and finds the most stressed spot. The safety factor is how strong the material is divided by the stress at that spot.

## Why not exactly 1?

Because real life is messier than a simulation. Plastic is a little weaker on a hot day. A print can have a weak layer. Someone will drop it. A factor of 2 leaves room for all of that.

## Why not 10?

Because strength costs material, and material costs money and weight. A bracket with a safety factor of 10 is heavier and pricier than it needs to be. When Fari finds a part that's far stronger than needed, it may thin it out to save cost, then check it again.

## What happens when a part fails

If a part comes in under 2, the design doesn't pass. Fari changes it, usually by adding a rib, thickening a wall or switching material, and runs every check again. You only ever see designs where every part clears the bar, and you can see by how much.`,
  },
  {
    slug: "printed-moulded-or-machined",
    title: "Printed, moulded or machined: how Fari picks how parts are made",
    dek: "The same part can be made three different ways. The right one depends on how many you want.",
    date: "2026-11-10", tag: "Manufacturing", art: "outdoors",
    body: `Every custom part in a Fari design has to be made somehow. The choice changes the price more than almost anything else, and it mostly comes down to one question: how many?

## One to a few dozen: 3D printing

Printing needs no tooling, so the first part costs about the same as the hundredth. It's perfect for your first unit and for small batches. The trade-off is that each part is slow to make, and the surface shows faint layer lines unless it's finished.

## Hundreds to millions: injection moulding

Moulding needs a steel or aluminium mould, which is costly up front. But once it exists, each part costs very little and comes out smooth and strong. Fari designs parts that could be moulded later, with even walls and gentle draft angles, so moving from printing to moulding doesn't mean redesigning.

## When it has to be metal: machining and sheet metal

Brackets, heat sinks and anything that takes real force may need metal. Machining carves a part from a solid block; sheet metal is cut and bent. Both cost more per part than plastic, so Fari only reaches for metal when a check says plastic won't do.

## What you'll see

Your build sheet says how each part is made and why. When you order more units, Fari re-prices the whole design, and tells you the quantity at which a different process becomes cheaper.`,
  },
  {
    slug: "why-firmware-runs-in-simulation",
    title: "Why every Fari design runs its real firmware in simulation",
    dek: "Testing the code that will ship, not a sketch of it, is how Fari catches the bugs that hardware hides.",
    date: "2026-11-03", tag: "Engineering", art: "wearables",
    body: `Hardware bugs are rarely in the hardware. They're in the code that tells the hardware what to do: a sensor read too slowly, a motor left running, a sleep mode that never sleeps.

## The same code, a pretend world

Fari writes firmware for every design that has electronics. Then it compiles that exact code and runs it against a simulated world: the sensors read values from the simulation, and the motors and lights change the simulation in return. The code doesn't know it isn't running on a real device.

## What that catches

- **Logic bugs.** The robot that turns left when it should turn right, or never stops watering.
- **Timing bugs.** The edge sensor that's read too late to stop the wheels in time.
- **Power bugs.** The radio that stays awake and drains the battery in a week instead of a month.

## Thousands of runs, not one

Because it's a simulation, Fari can run the firmware through many situations, like different desks, different light, a nearly empty battery, and report the worst case, not a lucky one.

## Then the real thing

When your first unit arrives, it runs the same firmware that passed in simulation. You can still change it: ask Fari for a new behaviour and it updates the code and runs the tests again before anything is sent to the device.`,
  },
];

export const postBySlug = (slug: string) => POSTS.find((p) => p.slug === slug);
export const fmtDate = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
