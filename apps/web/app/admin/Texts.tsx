"use client";

import { api } from "@repo/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { useState } from "react";

type Locale = "de" | "en";
type Entry = { key: string } & Record<Locale, { default: string; value: string | null }>;

// Every server-sent mail: keys are email.<id>.subject / email.<id>.body.
const MAILS = [
  {
    id: "resetPassword",
    title: "Passwort zurücksetzen",
    trigger: "„Passwort vergessen“ in der App oder im Admin-Login",
    placeholders: "{url} = Link zum Zurücksetzen (Pflicht)",
  },
];
const PART: Record<string, string> = { subject: "Betreff", body: "Text" };

// App copy and mail texts. Saving writes an override into `translations`,
// which the app, push messages and mails read live (no build / OTA needed).
export function Texts({ mode }: { mode: "app" | "email" }) {
  const entries = useQuery(api.i18n.adminList);
  const [search, setSearch] = useState("");
  const [changedOnly, setChangedOnly] = useState(false);

  if (entries === undefined) return <p>…</p>;
  if (entries === null) return <p className="error">Kein Admin-Zugang für dieses Konto.</p>;

  if (mode === "email") {
    return (
      <>
        {MAILS.map((mail) => (
          <section key={mail.id} className="tile detail">
            <h2 className="display detail-name">{mail.title}</h2>
            <p className="muted">
              Aktion: <span className="mono">{mail.id}</span> · ausgelöst durch {mail.trigger}
              <br />
              Platzhalter: {mail.placeholders} · Versand in der App-Sprache des Kontos, sonst Deutsch
            </p>
            {entries
              .filter((e) => e.key.startsWith(`email.${mail.id}.`))
              .map((e) => (
                <TextRow key={e.key} entry={e} label={PART[e.key.split(".").pop()!] ?? e.key} />
              ))}
          </section>
        ))}
      </>
    );
  }

  const q = search.trim().toLowerCase();
  const changed = (e: Entry) => (["de", "en"] as const).some((l) => e[l].value !== null && e[l].value !== e[l].default);
  const rows = entries
    .filter((e) => !e.key.startsWith("email."))
    .filter((e) => !changedOnly || changed(e))
    .filter((e) => !q || [e.key, e.de.value ?? e.de.default, e.en.value ?? e.en.default].some((s) => s.toLowerCase().includes(q)));

  return (
    <>
      <div className="toolbar">
        <input
          className="search"
          type="search"
          placeholder="Schlüssel oder Text suchen"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <label className="muted">
          <input type="checkbox" checked={changedOnly} onChange={(e) => setChangedOnly(e.target.checked)} /> nur geänderte
        </label>
        <span className="muted">{rows.length} Texte</span>
      </div>
      <p className="muted">Änderungen wirken sofort in der App. Leeres Feld = Standard aus dem Code.</p>
      {rows.map((e) => (
        <section key={e.key} className="tile text-entry">
          <TextRow entry={e} label={e.key} />
        </section>
      ))}
    </>
  );
}

function TextRow({ entry, label }: { entry: Entry; label: string }) {
  return (
    <div className="text-row">
      <h3 className="label mono">{label}</h3>
      <div className="text-cols">
        {(["de", "en"] as const).map((l) => (
          <TextField key={`${l}:${entry[l].value}`} locale={l} entryKey={entry.key} {...entry[l]} />
        ))}
      </div>
    </div>
  );
}

function TextField({ locale, entryKey, ...t }: { locale: Locale; entryKey: string; default: string; value: string | null }) {
  const setText = useMutation(api.i18n.setText);
  const initial = t.value ?? t.default;
  const [draft, setDraft] = useState(initial);
  const [state, setState] = useState<"idle" | "saving" | string>("idle");
  const edited = t.value !== null && t.value !== t.default;

  const save = async (value: string) => {
    setState("saving");
    try {
      await setText({ locale, key: entryKey, value });
      setState("idle");
    } catch (e) {
      setState(e instanceof ConvexError ? String(e.data) : "Speichern fehlgeschlagen.");
    }
  };

  return (
    <div className="text-field">
      <span className="muted">
        {locale.toUpperCase()}
        {edited ? " · geändert" : ""}
      </span>
      <textarea
        aria-label={`${entryKey} (${locale})`}
        value={draft}
        rows={Math.min(8, Math.max(2, Math.ceil(draft.length / 60) + (draft.match(/\n/g)?.length ?? 0)))}
        onChange={(e) => setDraft(e.target.value)}
      />
      <span className="text-actions">
        <button className="link" disabled={draft === initial || state === "saving"} onClick={() => void save(draft)}>
          Speichern
        </button>
        {edited ? (
          <button className="link" disabled={state === "saving"} onClick={() => void save("")}>
            Standard wiederherstellen
          </button>
        ) : null}
        {state !== "idle" && state !== "saving" ? <span className="error-inline">{state}</span> : null}
      </span>
    </div>
  );
}
