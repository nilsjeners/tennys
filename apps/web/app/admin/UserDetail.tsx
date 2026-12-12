"use client";

import { api } from "@repo/backend/convex/_generated/api";
import type { Id } from "@repo/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { date } from "./Users";

const SKILL: Record<string, string> = { beginner: "Anfänger:in", intermediate: "Fortgeschritten", pro: "Profi" };
const HAND: Record<string, string> = { left: "Links", right: "Rechts" };

export function UserDetail({ userId, onBack }: { userId: Id<"users">; onBack: () => void }) {
  const data = useQuery(api.admin.userDetail, { userId });
  const back = (
    <button className="link" onClick={onBack}>
      ← Alle Nutzer:innen
    </button>
  );
  if (data === undefined) return <>{back}<p>…</p></>;
  if (data === null) return <p className="error">Kein Admin-Zugang für dieses Konto.</p>;
  if (!data.user) return <>{back}<p className="muted">Nutzer:in nicht gefunden.</p></>;
  const { user, profiles } = data;

  return (
    <>
      {back}
      <section className="tile detail">
        <h2 className="label">Konto</h2>
        <dl className="facts">
          <dt>E-Mail</dt><dd>{user.email}</dd>
          <dt>Rollen</dt><dd>{user.roles.join(", ")}</dd>
          <dt>Login</dt><dd>{user.authProvider}</dd>
          <dt>Sprache</dt><dd>{user.language ?? "Gerätesprache"}</dd>
          <dt>Registriert</dt><dd>{date(user.createdAt)}</dd>
          <dt>Zuletzt aktiv</dt><dd>{user.lastActiveAt ? new Date(user.lastActiveAt).toLocaleString("de-DE") : "–"}</dd>
        </dl>
      </section>

      {profiles.length === 0 ? <p className="muted">Noch kein Spielerprofil.</p> : null}
      {profiles.map((p) => (
        <section key={p.id} className="tile detail">
          <div className="user-cell">
            {p.avatarUrl ? <img src={p.avatarUrl} alt="" className="avatar-lg" /> : null}
            <div>
              <h2 className="display detail-name">{p.displayName}</h2>
              <p className="muted">
                {p.username ? `@${p.username}` : null}
                {p.isDeleted ? " · gelöscht" : null}
              </p>
            </div>
          </div>
          <div className="tiles detail-ratings">
            <div>
              <h3 className="label">Einzel-Rating</h3>
              <p className="tile-value display">{Math.round(p.ratingSingles)}</p>
            </div>
            <div>
              <h3 className="label">Doppel-Rating</h3>
              <p className="tile-value display">{Math.round(p.ratingDoubles)}</p>
            </div>
            <div>
              <h3 className="label">Matches</h3>
              <p className="tile-value display">{p.matchCount}</p>
            </div>
          </div>
          <dl className="facts">
            <dt>Geschlecht</dt><dd>{p.gender}</dd>
            <dt>Spielhand</dt><dd>{HAND[p.handedness] ?? p.handedness}</dd>
            <dt>Niveau</dt><dd>{p.skillLevel ? SKILL[p.skillLevel] : "–"}</dd>
            <dt>Stadt</dt><dd>{p.city ?? "–"}</dd>
            <dt>Verein</dt><dd>{p.club ?? "–"}</dd>
          </dl>

          <h3 className="label">Letzte Matches</h3>
          {p.recentMatches.length === 0 ? <p className="muted">Noch keine Matches.</p> : null}
          <table className="table">
            <tbody>
              {p.recentMatches.map((m) => (
                <tr key={m.matchId}>
                  <td>{date(m.dateTime)}</td>
                  <td>{m.type === "singles" ? "Einzel" : "Doppel"}</td>
                  <td className={m.sideA.won ? "won" : undefined}>{m.sideA.name}</td>
                  <td className="mono">
                    {m.sideA.scores.map((s, i) => `${s}:${m.sideB.scores[i]}`).join("  ")}
                  </td>
                  <td className={m.sideB.won ? "won" : undefined}>{m.sideB.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </>
  );
}
