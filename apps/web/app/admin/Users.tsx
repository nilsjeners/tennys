"use client";

import { api } from "@repo/backend/convex/_generated/api";
import type { Id } from "@repo/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { useState } from "react";

const PAGE = 10;
type SortKey = "name" | "createdAt" | "lastActiveAt" | "matchCount";
const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "name", label: "Name" },
  { key: "createdAt", label: "Registriert" },
  { key: "lastActiveAt", label: "Zuletzt aktiv" },
  { key: "matchCount", label: "Matches" },
];

export const date = (t: number | null) => (t ? new Date(t).toLocaleDateString("de-DE") : "–");

export function Users({ onOpen }: { onOpen: (id: Id<"users">) => void }) {
  const users = useQuery(api.admin.listUsers);
  const [todayOnly, setTodayOnly] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "createdAt", desc: true });
  const [page, setPage] = useState(0);
  const [todayStart] = useState(() => new Date().setHours(0, 0, 0, 0));

  if (users === undefined) return <p>…</p>;
  if (users === null) return <p className="error">Kein Admin-Zugang für dieses Konto.</p>;

  const name = (u: (typeof users)[number]) => u.displayName ?? u.email;
  const rows = users
    .filter((u) => !todayOnly || (u.lastActiveAt ?? 0) >= todayStart)
    .sort((a, b) => {
      const d =
        sort.key === "name"
          ? name(a).localeCompare(name(b), "de")
          : (a[sort.key] ?? 0) - (b[sort.key] ?? 0);
      return sort.desc ? -d : d;
    });
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);
  const by = (key: SortKey) => {
    setSort((s) => ({ key, desc: s.key === key ? !s.desc : key !== "name" }));
    setPage(0);
  };

  return (
    <>
      <div className="toolbar">
        <div className="segmented" role="group" aria-label="Filter">
          <button aria-pressed={!todayOnly} onClick={() => { setTodayOnly(false); setPage(0); }}>
            Alle ({users.length})
          </button>
          <button aria-pressed={todayOnly} onClick={() => { setTodayOnly(true); setPage(0); }}>
            Heute aktiv
          </button>
        </div>
      </div>
      <table className="table">
        <thead>
          <tr>
            {COLUMNS.map((c) => (
              <th key={c.key} aria-sort={sort.key === c.key ? (sort.desc ? "descending" : "ascending") : undefined}>
                <button className="link" onClick={() => by(c.key)}>
                  {c.label} {sort.key === c.key ? (sort.desc ? "↓" : "↑") : ""}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(current * PAGE, current * PAGE + PAGE).map((u) => (
            <tr key={u.id} className="row-link" onClick={() => onOpen(u.id)}>
              <td>
                <button className="link user-cell" onClick={() => onOpen(u.id)}>
                  {u.avatarUrl ? <img src={u.avatarUrl} alt="" className="avatar-sm" /> : <span className="avatar-sm" />}
                  <span>
                    {u.displayName ?? <span className="muted">ohne Profil</span>}
                    <br />
                    <span className="muted">{u.email}</span>
                  </span>
                </button>
              </td>
              <td>{date(u.createdAt)}</td>
              <td>{date(u.lastActiveAt)}</td>
              <td>{u.matchCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 ? <p className="muted">Keine Nutzer:innen.</p> : null}
      <div className="pager">
        <button className="link" disabled={current === 0} onClick={() => setPage(current - 1)}>
          ← Zurück
        </button>
        <span className="muted">
          Seite {current + 1} von {pages} · {rows.length} Nutzer:innen
        </span>
        <button className="link" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
          Weiter →
        </button>
      </div>
    </>
  );
}
