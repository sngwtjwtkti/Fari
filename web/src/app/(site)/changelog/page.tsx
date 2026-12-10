import { PageHero } from "@/components/site/blocks";
import { CHANGELOG } from "@/lib/content/help";
import { fmtDate } from "@/lib/content/blog";

export const metadata = { title: "Changelog", description: "What's new on Fari." };

export default function Changelog() {
  return (
    <main>
      <PageHero title="Changelog" lede="What's new on Fari, newest first." />
      <section className="sec-tight">
        <div className="wrap">
          <ol className="log">
            {CHANGELOG.map((e, i) => (
              <li key={i}>
                <time dateTime={e.date}>{fmtDate(e.date)}</time>
                <div><h2 className="display-n">{e.title}</h2><ul>{e.items.map((x) => <li key={x}>{x}</li>)}</ul></div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  );
}
