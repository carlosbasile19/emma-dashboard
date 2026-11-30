import { redirect } from "next/navigation";

type SP = Promise<Record<string, string | string[] | undefined>>;

// Bookmarks. Middleware sends this path to Overview and keeps the query.
// This redirect remains if that check is removed.
export default async function OutcomesRedirect({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(sp)) {
    if (typeof value === "string") qs.set(key, value);
    else if (Array.isArray(value)) {
      for (const item of value) qs.append(key, item);
    }
  }
  const query = qs.toString();
  redirect(query ? `/dashboard?${query}` : "/dashboard");
}
