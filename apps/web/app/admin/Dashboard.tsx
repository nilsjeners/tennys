"use client";

import { api } from "@repo/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";

const RANGES = [7, 30, 90, 180, 365];
const DAY = 24 * 60 * 60 * 1000;

type Series = { today: number; series: number[] };

export function Dashboard({ onReports }: { onReports: () => void }) {
  const [days, setDays] = useState(30);
  // Local midnight; new value (and fresh query) once the date changes on reload.
  const [todayStart] = useState(() => new Date().setHours(0, 0, 0, 0));
  const data = useQuery(api.admin.dashboard, { days, todayStart });

  const switcher = (
    <div className="segmented" role="group" aria-label="Zeitraum des Verlaufs">
      {RANGES.map((d) => (
        <button key={d} aria-pressed={d === days} onClick={() => setDays(d)}>
          {d} Tage
        </button>
      ))}
    </div>
  );
  if (data === undefined) return <>{switcher}<p>…</p></>;
  if (data === null) return <p className="error">Kein Admin-Zugang für dieses Konto.</p>;

  const day = (i: number) =>
    new Date(data.since + i * data.bucketDays * DAY).toLocaleDateString("de-DE", {
      day: "2-digit",
      month: "2-digit",
      ...(data.bucketDays > 1 && { year: "2-digit" }),
    });
  const tile = (title: string, s: Series, sub?: string) => (
    <section className="tile">
      <h2 className="label">{title}</h2>
      <p className="tile-value display">{s.today.toLocaleString("de-DE")}</p>
      <p className="muted">heute{sub ? ` · ${sub}` : ""}</p>
      <Bars series={s.series} label={(i) => (data.bucketDays > 1 ? `Woche ab ${day(i)}` : day(i))} />
    </section>
  );

  return (
    <>
      {switcher}
      <div className="tiles">
        {tile("Aktive Nutzer", data.active)}
        {tile("Neue Nutzer", data.newUsers, `gesamt ${data.totalUsers.toLocaleString("de-DE")}`)}
        {tile("Einzel-Matches", data.singles)}
        {tile("Doppel-Matches", data.doubles)}
        {tile("Kommentare", data.comments)}
        {tile("Reaktionen", data.reactions)}
        {tile("Neue Freundschaften", data.friendships)}
        <section className="tile">
          <h2 className="label">Offene Meldungen</h2>
          <p className="tile-value display">{data.openReports}</p>
          <button className="link" onClick={onReports}>
            Zu den Meldungen
          </button>
        </section>
      </div>
    </>
  );
}

function Bars({ series, label }: { series: number[]; label: (i: number) => string }) {
  const max = Math.max(1, ...series);
  return (
    <>
      <div className="bars" role="img" aria-label={`Verlauf, Maximum ${max}`}>
        {series.map((n, i) => (
          <div key={i} className="bar" title={`${label(i)}: ${n}`}>
            <span style={{ height: `${(n / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="bars-axis muted">
        <span>{label(0)}</span>
        <span>max {max}</span>
        <span>{label(series.length - 1)}</span>
      </div>
    </>
  );
}
