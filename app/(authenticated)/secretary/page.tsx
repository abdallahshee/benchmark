import { Badge, Button, Divider, Group, SimpleGrid, Skeleton, Stack, Text } from "@mantine/core";
import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminPage, EmptyState, Panel, StatCard } from "@/components/admin-ui";
import { LinkButton } from "@/components/link-button";
import { requireRole } from "@/lib/auth";
import { displayName, formatDateTime, formatDay, formatMoney } from "@/lib/formats";
import { getSecretaryDashboard } from "@/lib/queries/secretary";

export const metadata: Metadata = { title: "Dashboard" };

export default function SecretaryDashboardPage() {
  return (
    <Suspense
      fallback={
        <AdminPage title="Dashboard">
          <Skeleton height={420} radius="md" />
        </AdminPage>
      }
    >
      <SecretaryDashboardContent />
    </Suspense>
  );
}

async function SecretaryDashboardContent() {
  const user = await requireRole("secretary"); // check access before any query runs

  // The site comes from the signed-in user's profile, never from the URL.
  const data = user.siteId ? await getSecretaryDashboard(user.siteId) : null;

  // No site on the profile, or the site no longer exists.
  if (!data?.site) {
    return (
      <AdminPage title={`Welcome, ${user.firstName || "Secretary"}`}>
        <Panel>
          <EmptyState
            title="No site assigned yet"
            text="Ask the engineer to assign you to a site. Until then you can't see reports or register workers."
          />
        </Panel>
      </AdminPage>
    );
  }

  const { site, foreman, today, total, thisMonth, workerCount, recent } = data;
  const active = site.status === "active";
  const latest = recent[0];

  return (
    <AdminPage
      title={`Welcome, ${user.firstName || "Secretary"}`}
      description={`Site: ${site.name}`}
      actions={<LinkButton href="/secretary/workers/new">Add worker</LinkButton>}
    >
      {/* Today's report */}
      <Panel
        title="Today's report"
        description="One report per site, every day"
        action={
          today ? (
            <Badge variant="dot" color="green">
              Submitted
            </Badge>
          ) : active ? (
            <Badge variant="dot" color="yellow">
              Waiting
            </Badge>
          ) : undefined
        }
      >
        <Group justify="space-between" align="center" gap="md">
          <Text c={today || !active ? undefined : "dimmed"} maw={560}>
            {today
              ? `The foreman submitted today's report at ${formatDateTime(today.createdAt)}.`
              : active
                ? "The foreman hasn't submitted today's report yet."
                : "This site is completed, so no new reports are expected."}
          </Text>
          {today ? (
            <LinkButton href={`/secretary/reports/${today.id}`}>View report</LinkButton>
          ) : active && foreman ? (
            <LinkButton href="/secretary/foreman" variant="light">
              View foreman
            </LinkButton>
          ) : null}
        </Group>
      </Panel>

      {/* Numbers */}
      <SimpleGrid cols={{ base: 2, md: 4 }}>
        <StatCard label="Reports submitted" value={total} icon="reports" color="blue" />
        <StatCard label="This month" value={thisMonth} icon="inbox" color="yellow" />
        <StatCard
          label="Registered workers"
          value={workerCount}
          icon="users"
          color="teal"
          href="/secretary/workers"
          linkText="View workers →"
        />
        <StatCard
          label="Last report"
          value={latest ? formatDay(latest.createdAt) : "None yet"}
          icon="check"
          color="green"
        />
      </SimpleGrid>

      {/* Recent reports */}
      <Panel
        title="Recent reports"
        description="Your site's five latest"
        action={
          <LinkButton href="/secretary/reports" size="xs" variant="light">
            All reports
          </LinkButton>
        }
        flush
      >
        {recent.length === 0 ? (
          <EmptyState
            title="No reports yet"
            text="Reports appear here as soon as the foreman submits them."
          />
        ) : (
          <Stack gap={0}>
            {recent.map((r, i) => (
              <div key={r.id}>
                {i > 0 && <Divider />}
                <Group justify="space-between" px="lg" py="sm" wrap="nowrap" align="center">
                  <div>
                    <Text fw={600} size="sm">
                      {formatDay(r.createdAt)}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {displayName({
                        firstName: r.creatorFirstName,
                        lastName: r.creatorLastName,
                      })}
                      {` · submitted ${formatDateTime(r.createdAt)}`}
                    </Text>
                  </div>
                  <Group gap="md" wrap="nowrap">
                    <Text size="sm" c="dimmed" visibleFrom="sm">
                      {r.workersOnDuty} {r.workersOnDuty === 1 ? "worker" : "workers"} ·{" "}
                      {formatMoney(r.materialsCost)}
                    </Text>
                    <Group gap="xs" wrap="nowrap">
                      <Button
                        component="a"
                        href={`/api/reports/${r.id}/pdf`}
                        size="xs"
                        variant="default"
                      >
                        PDF
                      </Button>
                      <LinkButton href={`/secretary/reports/${r.id}`} size="xs" variant="light">
                        View
                      </LinkButton>
                    </Group>
                  </Group>
                </Group>
              </div>
            ))}
          </Stack>
        )}
      </Panel>
    </AdminPage>
  );
}