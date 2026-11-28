import { Button, Skeleton } from "@mantine/core";
import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminPage, EmptyState, Panel } from "@/components/admin-ui";
import { LinkButton } from "@/components/link-button";
import { requireRole } from "@/lib/auth";
import {
  getSiteReports,
  hasReportForToday,
  parseReportFilters,
} from "@/lib/queries/site-reports";
import { SiteReportsSection } from "@/components/reports/site-reports-section";

export const metadata: Metadata = { title: "Reports" };

type PageProps = {
  searchParams: Promise<{
    status?: string | string[];
    from?: string | string[];
    to?: string | string[];
    page?: string | string[];
  }>;
};

export default function ForemanReportsPage({ searchParams }: PageProps) {
  return (
    <Suspense fallback={<Skeleton height={420} radius="md" />}>
      <ForemanReports searchParams={searchParams} />
    </Suspense>
  );
}

async function ForemanReports({ searchParams }: PageProps) {
  const user = await requireRole("foreman");

  if (!user.siteId) {
    return (
      <AdminPage
        title="Reports"
        description="Your site's reports, newest first."
        back={{ href: "/foreman", label: "Dashboard" }}
      >
        <Panel>
          <EmptyState
            title="No site assigned yet"
            text="Ask the engineer to assign you to a site. Until then you can't see reports."
          />
        </Panel>
      </AdminPage>
    );
  }

  const filters = parseReportFilters(await searchParams);

  const [data, reportExistsToday] = await Promise.all([
    getSiteReports({ siteId: user.siteId, ...filters }),
    hasReportForToday(user.siteId),
  ]);

  return (
    <AdminPage
      title="Reports"
      description="Your site's reports, newest first."
      back={{ href: "/foreman", label: "Dashboard" }}
      actions={
        reportExistsToday ? (
          <Button disabled>
            Today's report already exists
          </Button>
        ) : (
          <LinkButton href="/foreman/reports/new">
            Create Today's report
          </LinkButton>
        )
      }
    >
      <SiteReportsSection
        data={data}
        filters={filters}
        basePath="/foreman/reports"
        detailsBasePath="/foreman/reports"
      />
    </AdminPage>
  );
}