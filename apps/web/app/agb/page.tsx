import type { Metadata } from "next";
import { LOCALES, TERMS_SECTIONS } from "@repo/backend/convex/lib/locales";
import { LegalPage } from "../LegalPage";

export const metadata: Metadata = { title: "Nutzungsbedingungen — Tennys" };

// Same copy as the in-app terms screen (bundled source, not dashboard edits).
function Terms({ locale }: { locale: "de" | "en" }) {
  const t = LOCALES[locale];
  return (
    <>
      <p className="label">{t["legal.updated"]}</p>
      {TERMS_SECTIONS.map((key) => (
        <section key={key}>
          <h2>{t[`legal.terms.${key}.title`]}</h2>
          <p>{t[`legal.terms.${key}.body`]}</p>
        </section>
      ))}
    </>
  );
}

export default function Agb() {
  return (
    <LegalPage title="Nutzungsbedingungen">
      <p className="lang-switch"><a href="#en">English version below</a></p>
      <Terms locale="de" />
      <h1 id="en" className="display">Terms of Use</h1>
      <Terms locale="en" />
    </LegalPage>
  );
}
