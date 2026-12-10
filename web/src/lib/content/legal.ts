export type LegalDoc = { slug: string; title: string; short: string; updated: string; body: string };

const CO = "Doorstep Labs LLC";

export const LEGAL: LegalDoc[] = [
  {
    slug: "terms", title: "Terms of Service", short: "The agreement between you and Fari.", updated: "2026-12-10",
    body: `These Terms of Service ("Terms") are an agreement between you and ${CO}, a Montana limited liability company ("Fari", "we", "us"). They cover your use of the Fari website, apps and services (the "Service"). By creating an account or using the Service, you agree to these Terms. If you don't agree, don't use the Service.

## 1. Who can use Fari

You must be at least 18, or the age of majority where you live, to create an account or place an order. If you use Fari on behalf of a company, you confirm you're allowed to accept these Terms for it.

## 2. Your account

Keep your sign-in details safe and tell us straight away if you think someone else has used your account. You're responsible for what happens under your account. We may suspend accounts that break these Terms or put others at risk.

## 3. What Fari does

Fari turns your description of a physical product into a design: 3D models, circuits, firmware, parts lists, test results and build sheets ("Outputs"). Fari can also arrange for your design to be manufactured and shipped ("Orders").

Fari's tests are simulations and automated checks. They catch most problems, but they can't capture every real-world condition. Before relying on a design for anything important, and before ordering in quantity, you should build and test a real unit.

## 4. Your ideas and your designs

**You own your ideas and your Outputs.** Subject to these Terms and to payment of any fees, we assign to you all rights we have in the Outputs made for your projects. You can use, change, sell and manufacture them anywhere, with or without Fari.

You give us a limited licence to store, process and copy your project content only as needed to run the Service for you: to design, test, price and make your things, to keep backups, and to keep the Service safe. We don't publish your projects, and we don't use your private projects in our marketing without your permission.

Parts, standard components and third-party libraries in a design remain owned by their makers and are used under their own licences. Your build sheet lists them.

## 5. Acceptable use

You agree to follow the [Acceptable Use Policy](/legal/acceptable-use). In short: no weapons, nothing designed to hurt people, nothing illegal, and no attempts to break or abuse the Service. We may refuse, pause or cancel any project or Order that we believe breaks that policy.

## 6. Plans, fees and billing

Some features need a paid plan. Prices are shown on the [Pricing](/pricing) page before you pay. Plans renew automatically each billing period until you cancel. You can cancel any time from Account settings; your plan stays active until the end of the period you've paid for. Except where the law requires otherwise, plan fees are not refundable. We may change prices with at least 30 days' notice; changes apply from your next billing period.

## 7. Orders

When you place an Order, you'll see the total price, including parts, manufacturing, assembly and shipping, and an estimated ship date before you pay. An Order is accepted when we confirm it. Manufacturing, shipping, returns and refunds are covered by the [Orders, Shipping and Returns policy](/legal/orders).

## 8. Product safety and your responsibility

You decide whether and how to use the things you design. You're responsible for checking that a product is right for its intended use, that it meets the laws and standards that apply where it will be used or sold (for example electrical, toy-safety or radio rules), and for any certification that selling it requires. Fari can help you understand what may apply, but that help is not legal or regulatory advice.

## 9. The Service is provided "as is"

We work hard to make Fari accurate and reliable, but to the fullest extent the law allows, the Service and Outputs are provided "as is" and "as available", without warranties of any kind, express or implied, including fitness for a particular purpose, merchantability and non-infringement. This does not limit any rights you have under consumer law that can't be excluded, or our obligations to you under the Orders policy.

## 10. Limitation of liability

To the fullest extent the law allows, Fari is not liable for indirect, incidental, special, consequential or punitive damages, or for lost profits, data or goodwill. Our total liability for any claim relating to the Service is limited to the greater of the amount you paid us in the 12 months before the claim, or US $100. Nothing in these Terms limits liability for death or personal injury caused by negligence, for fraud, or for anything else that can't be limited by law.

## 11. Indemnity

If you use Fari to make or sell a product and someone brings a claim against us because of how you used, marketed or sold it, or because you broke these Terms, you agree to cover our reasonable costs of that claim, to the extent the law allows.

## 12. Ending your account

You can delete your account at any time in Account settings. We may suspend or close accounts that break these Terms. Sections 4, 9, 10, 11 and 13 continue after your account ends.

## 13. Law and disputes

These Terms are governed by the laws of the State of Montana, USA, without regard to its conflict-of-laws rules. Courts in Montana have jurisdiction, unless consumer law where you live gives you the right to bring a claim in your local courts. Before starting a formal dispute, please [contact us](/contact) so we can try to fix it.

## 14. Changes

We may update these Terms. If a change is significant, we'll tell you by email or in the app at least 14 days before it takes effect. If you keep using Fari after that, the new Terms apply.

## 15. Contact

Questions about these Terms? Write to us through the [contact page](/contact), choosing "Legal".`,
  },
  {
    slug: "privacy", title: "Privacy Policy", short: "What we collect, why, and your choices.", updated: "2026-12-10",
    body: `This policy explains how ${CO} ("Fari", "we") handles personal information when you use Fari. We collect only what we need to run the Service, and we never sell your personal information.

## What we collect

- **Account details.** Your name, email address and password (stored only as a secure hash by our authentication provider).
- **Your projects.** The descriptions, messages, files and designs you create, and the results of Fari's tests.
- **Orders.** Shipping name and address, phone number for delivery, and order history. Card payments are handled by our payment provider; we never see or store your full card number.
- **Messages to us.** What you send through the contact form or newsletter sign-up.
- **Technical data.** Basic logs such as IP address, browser type and the pages you request, kept to run, secure and debug the Service.

## How we use it

- To provide the Service: designing, testing, pricing, making and shipping your things.
- To keep you signed in and keep your account secure.
- To send emails you need, such as sign-in links, order updates and receipts, and, if you asked, our newsletter.
- To understand and fix problems, and to improve Fari in aggregate.
- To meet legal obligations, such as tax and accounting records for orders.

Where the GDPR or UK GDPR applies, our legal bases are: performing our contract with you, our legitimate interests in running and improving a secure service, your consent (for the newsletter, which you can withdraw any time), and legal obligations.

## AI processing

Fari uses large language models to understand your descriptions and to design your projects. The content of your projects is sent to our AI provider for that purpose only. Our provider processes it under contract on our behalf and does not use it to train its models.

## Who we share it with

We share personal information only with service providers who help us run Fari, under contracts that require them to protect it:

| Provider | What for |
| --- | --- |
| Supabase | Database, file storage and sign-in |
| Cloudflare | Hosting the website and protecting it from attacks |
| OpenAI | AI models that understand and design your projects |
| Modal | Computers that run Fari's design and test engine |
| Stripe | Payments (when you buy a plan or place an order) |
| Manufacturing and shipping partners | Making and delivering your order (they receive only what they need) |

We may also disclose information if the law requires it, to protect people from harm, or as part of a sale or merger of our business (in which case this policy continues to apply).

## International transfers

We're based in the United States and our providers may process data in the US and other countries. Where required, we use safeguards such as the European Commission's Standard Contractual Clauses.

## How long we keep it

We keep your account and projects until you delete them or your account. Order and payment records are kept for as long as tax and accounting law requires (usually up to 7 years). Logs are kept for a short time, usually no more than 90 days.

## Your rights

Depending on where you live, you can ask to access, correct, delete or export your personal information, object to or restrict some processing, and withdraw consent. You can change your name, email and password and delete your account yourself in Account settings. For anything else, [contact us](/contact). You also have the right to complain to your local data protection authority.

California residents: we don't sell or share personal information for cross-context behavioural advertising, and we don't use sensitive personal information for purposes that require an opt-out.

## Children

Fari isn't meant for children under 16, and we don't knowingly collect their information. If you think a child has given us personal information, contact us and we'll delete it.

## Security

We use encryption in transit, access controls that limit each person's data to their own account, and providers with strong security practices. No system is perfectly secure, so please use a strong, unique password.

## Changes

We'll post any changes here and update the date above. If a change is significant, we'll tell you by email or in the app.

## Contact

${CO}. Write to us through the [contact page](/contact), choosing "Legal".`,
  },
  {
    slug: "cookies", title: "Cookie Policy", short: "The few cookies Fari uses, and why.", updated: "2026-12-10",
    body: `Fari uses as few cookies as possible. We don't use advertising cookies, and we don't let third parties track you across other websites through Fari.

## Cookies we use

| Cookie | What it does | How long |
| --- | --- | --- |
| Supabase sign-in cookies (names start with sb-) | Keep you signed in and protect your account | Until you sign out, or up to about a week without use |
| Cloudflare security cookies (for example __cf_bm) | Tell real visitors apart from bots and attacks | Up to 30 minutes |

These are strictly necessary for Fari to work, so they don't need your consent under EU and UK rules.

## Local storage

When you type an idea on the home page and then sign in, we keep that idea briefly in your browser's session storage so it isn't lost. It's deleted as soon as your project starts, or when you close the tab.

## Analytics

If we add analytics in the future, we'll use a privacy-friendly tool, update this page first, and ask for consent where the law requires it.

## Managing cookies

You can block or delete cookies in your browser settings. If you block the sign-in cookies, you won't be able to sign in.`,
  },
  {
    slug: "acceptable-use", title: "Acceptable Use Policy", short: "What Fari won't make, and the rules for using it.", updated: "2026-12-10",
    body: `Fari can design almost anything physical. A few things it won't, because they put people at risk. This policy is part of our [Terms of Service](/legal/terms).

## Things Fari won't design or make

- **Weapons.** Firearms, firearm parts and accessories that increase lethality, explosives, ammunition, and anything designed to hurt people or animals.
- **Dangerous substances.** Equipment intended to make drugs, poisons, or chemical, biological or radiological agents.
- **Surveillance of others without consent.** Hidden cameras, covert trackers or listening devices meant to watch people who haven't agreed to it.
- **Medical devices.** Things that diagnose, treat or monitor a medical condition, or that people's health would depend on.
- **Safety-critical equipment.** Things that people's safety would depend on, such as vehicle brakes, climbing protection, child car seats or life jackets.
- **High-energy systems.** Mains-voltage wiring inside your product, high-voltage circuits, large battery packs, high-power lasers, and anything that could easily start a fire. (Products may use standard certified plug-in power adapters.)
- **Illegal products.** Anything illegal to make, own or sell where it will be made or used, and counterfeits or copies of other people's protected designs, trademarks or patents.

If a request is close to one of these lines, Fari may decline, suggest a safer version, or ask a person on our team to review it.

## Rules for using the Service

- Don't try to get around Fari's safety checks or to get the AI to produce something on the list above.
- Don't attack, overload, scrape or reverse engineer the Service, or access other people's accounts or data.
- Don't upload content you don't have the right to use, or content that's illegal, hateful or harassing.
- Don't resell access to Fari without our written permission.

## What happens if the rules are broken

We may refuse or cancel a project or order, remove content, and suspend or close the account. Where we believe someone is at risk, or the law requires it, we may report it to the authorities.

## Reporting

If you see something on Fari that breaks this policy, tell us through the [contact page](/contact).`,
  },
  {
    slug: "orders", title: "Orders, Shipping and Returns", short: "How making, delivery and refunds work.", updated: "2026-12-10",
    body: `This policy covers physical things you order through Fari. It's part of our [Terms of Service](/legal/terms).

## Prices and quotes

Before you pay, you'll see one total price: parts, manufacturing, assembly, packaging and shipping, plus any taxes we collect. You'll also see an estimated ship date. Import duties for international orders may be charged by your country's customs on delivery; where we can, we'll show them up front.

## When your order starts

We start sourcing parts and making your thing once payment is confirmed. You'll get emails when it goes into production and when it ships, with tracking.

## Cancelling

You can cancel for a full refund until your order goes into production. After that, parts have been bought and work has started, so we can't cancel, but your return rights below still apply.

## Delivery

We ship to the countries shown at checkout. Delivery times depend on the carrier and destination. If your parcel is lost or arrives damaged, tell us within 14 days of the expected delivery date and we'll replace it or refund you.

## If something's wrong

Every Fari order is made to the design you approved. If what arrives doesn't match that design, has a manufacturing defect, or arrives broken, tell us within 30 days of delivery with a photo or short description. We'll repair it, replace it, or refund you, whichever makes the most sense, and we cover return shipping.

## Returns for change of mind

Most Fari products are custom-made to your design, so we can't accept returns just because you changed your mind, except where the law gives you that right. If you live in the EU or UK, custom-made goods are exempt from the 14-day withdrawal right, but your rights for faulty goods always apply.

## Design limits

A design that passed all of Fari's checks can still behave differently in the real world. If your first unit doesn't do what the approved design said it would, contact us: we'll work with you to fix the design and, where the problem is on our side, remake the unit at no cost.

## Refunds

Refunds go back to your original payment method, usually within 5 to 10 business days of approval.

## Contact

Questions about an order? Use the [contact page](/contact) and choose "Orders".`,
  },
];

export const legalBySlug = (slug: string) => LEGAL.find((d) => d.slug === slug);
