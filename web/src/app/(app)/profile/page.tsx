import { getMe, designsLeft } from "@/lib/me";
import { Group, Row, Ring, Icon } from "@/components/app/Rows";
import { SignOutRow } from "@/components/app/SignOutRow";

export const metadata = { title: "Profile" };

export default async function Profile() {
  const me = (await getMe())!;
  const left = designsLeft(me);
  const total = me.allowance + me.extra;
  const plan = me.plan[0].toUpperCase() + me.plan.slice(1);
  const since = me.since ? new Date(me.since).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }) : "";
  return (
    <main className="profile">
      <header className="prof-head">
        <span className="prof-avatar" aria-hidden="true">{me.name.slice(0, 1).toUpperCase()}</span>
        <div><h1>{me.name}</h1><p>{me.email}</p></div>
      </header>

      <Group>
        <Row href="/profile/account" icon="person" label="Account" value={me.name} />
        <Row href="/profile/plan" icon="card" label="Plan & billing" value={plan} />
        <Row href="/profile/plan" icon="gauge" label="Designs left" value={<Ring n={left} pct={total ? Math.round((left / total) * 100) : 0} />} />
      </Group>
      <Group>
        <Row href="/orders" icon="box" label="Orders" />
        <Row href="/help" icon="help" label="Help" />
        <Row href="/contact" icon="chat" label="Contact us" />
        <Row href="/legal/privacy" icon="shield" label="Privacy" />
        <Row href="/legal/terms" icon="doc" label="Terms" />
      </Group>
      {me.admin && (
        <Group>
          <Row href="/admin" icon="key" label="Admin" value="Full access" />
        </Group>
      )}
      <Group>
        <SignOutRow icon={<Icon name="out" />} />
      </Group>
      <p className="prof-foot">Making things with Fari{since ? ` since ${since}` : ""}.</p>
    </main>
  );
}
