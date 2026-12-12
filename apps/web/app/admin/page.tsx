import type { Metadata } from "next";
import { AdminApp } from "./AdminApp";

export const metadata: Metadata = {
  title: "Tennys Admin",
  robots: { index: false, follow: false },
};

// ?token=… comes from the password reset email (Better Auth redirect).
export default async function AdminPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  return <AdminApp resetToken={token} resetError={error} />;
}
