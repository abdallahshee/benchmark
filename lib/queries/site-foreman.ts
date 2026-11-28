import "server-only";

import { and, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { profiles, reports } from "@/db/schema";

// The foreman of one site, or null if none is assigned. A site has at most one. This function
// does NOT check access: callers must call requireRole("secretary") first and pass the site
// from the signed-in user's profile, never from the browser.
export async function getSiteForeman(siteId: string) {
  const [foreman] = await db
    .select({
      id: profiles.id,
      firstName: profiles.firstName,
      lastName: profiles.lastName,
      phone: profiles.phone,
      createdAt: profiles.createdAt,
      // Emails and sign-in times live in Supabase's auth.users. Times are epoch
      // milliseconds, so the values are plain numbers.
      email: sql<string | null>`(select u.email from auth.users u where u.id = ${profiles}.id)`,
      lastSignIn: sql<number | null>`(
        select (extract(epoch from u.last_sign_in_at) * 1000)::double precision
        from auth.users u where u.id = ${profiles}.id
      )`,
      // Only reports from this site, so the numbers never include another site's work.
      reportCount: sql<number>`(
        select count(*)::int from ${reports} r
        where r.created_by = ${profiles}.id and r.site_id = ${siteId}
      )`,
      lastReportAt: sql<number | null>`(
        select (extract(epoch from max(r.created_at)) * 1000)::double precision
        from ${reports} r
        where r.created_by = ${profiles}.id and r.site_id = ${siteId}
      )`,
    })
    .from(profiles)
    .where(and(eq(profiles.siteId, siteId), eq(profiles.role, "foreman")))
    .limit(1);

  return foreman ?? null;
}

export type SiteForeman = NonNullable<Awaited<ReturnType<typeof getSiteForeman>>>;