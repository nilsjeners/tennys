"use client";

import { api } from "@repo/backend/convex/_generated/api";
import type { Id } from "@repo/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { authClient } from "./auth-client";

const REASON: Record<string, string> = {
  spam: "Spam",
  abuse: "Beleidigung / Belästigung",
  inappropriate: "Unangemessen",
  blocked: "Blockiert",
};

type Action = "dismiss" | "deleteComment" | "removeAvatar" | "resetName";

// Open reports (App Store Guideline 1.2: react within 24h). Resolving one
// closes every open report on the same comment/profile.
export function Reports() {
  const reports = useQuery(api.moderation.listOpen);
  const resolve = useMutation(api.moderation.resolve);

  const act = (reportId: Id<"reports">, action: Action, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    void resolve({ reportId, action });
  };

  return (
    <main className="admin">
      <header className="admin-head">
        <h1 className="display">Meldungen</h1>
        <button className="link" onClick={() => void authClient.signOut()}>
          Abmelden
        </button>
      </header>

      {reports === undefined ? <p>…</p> : null}
      {reports === null ? <p className="error">Kein Admin-Zugang für dieses Konto.</p> : null}
      {reports?.length === 0 ? <p className="muted">Keine offenen Meldungen.</p> : null}

      {reports?.map((r) => (
        <article key={r.id} className="report">
          <div className="report-meta">
            <span className="tag">{r.targetType === "comment" ? "Kommentar" : "Profil"}</span>
            <span className="tag">{REASON[r.reason] ?? r.reason}</span>
            <span className="muted">
              {new Date(r.createdAt).toLocaleString("de-DE")} · von {r.reporterName ?? "unbekannt"}
            </span>
          </div>

          {r.targetType === "comment" ? (
            <p className="report-body">
              <strong>{r.profileName ?? "Ohne Profil"}:</strong> {r.commentText ?? <s>{r.snapshot}</s>}
              {r.commentText === null ? <span className="muted"> (bereits gelöscht)</span> : null}
            </p>
          ) : (
            <p className="report-body">
              {r.profileAvatarUrl ? <img src={r.profileAvatarUrl} alt="" className="report-avatar" /> : null}
              <strong>{r.profileName ?? "?"}</strong>
              <span className="muted"> · gemeldet als: {r.snapshot}</span>
            </p>
          )}

          <div className="report-actions">
            {r.targetType === "comment" && r.commentText !== null ? (
              <button onClick={() => act(r.id, "deleteComment", "Kommentar endgültig löschen?")}>Kommentar löschen</button>
            ) : null}
            {r.profileAvatarUrl ? (
              <button onClick={() => act(r.id, "removeAvatar", "Profilbild endgültig entfernen?")}>Profilbild entfernen</button>
            ) : null}
            {r.profileName ? (
              <button onClick={() => act(r.id, "resetName", "Name, @handle und Stadt zurücksetzen?")}>Name zurücksetzen</button>
            ) : null}
            <button className="quiet" onClick={() => act(r.id, "dismiss")}>
              Schließen ohne Aktion
            </button>
          </div>
        </article>
      ))}
    </main>
  );
}
