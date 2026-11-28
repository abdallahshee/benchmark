import { Anchor, Badge, Button, Group, SimpleGrid, Skeleton, Stack, Text } from "@mantine/core";
import type { Metadata } from "next";
import { Suspense } from "react";

import {
  AdminPage,
  Avatar,
  EmptyState,
  Field,
  Panel,
  StatCard,
  initialsOf,
} from "@/components/admin-ui";
import { requireRole } from "@/lib/auth";
import { displayName, formatDateTime, formatDay } from "@/lib/formats";
import { getSiteForeman } from "@/lib/queries/site-foreman";

export const metadata: Metadata = { title: "Foreman" };

const BACK = { href: "/secretary", label: "Dashboard" };

export default function SecretaryForemanPage() {
  return (
    <Suspense
      fallback={
        <AdminPage title="Foreman" back={BACK}>
          <Skeleton height={360} radius="md" />
        </AdminPage>
      }
    >
      <ForemanDetails />
    </Suspense>
  );
}

async function ForemanDetails() {
  const user = await requireRole("secretary"); // check access before any query runs

  // The site comes from the signed-in user's profile, never from the URL.
  const foreman = user.siteId ? await getSiteForeman(user.siteId) : null;

  if (!foreman) {
    return (
      <AdminPage title="Foreman" back={BACK}>
        <Panel>
          <EmptyState
            title="No foreman assigned yet"
            text="Ask the engineer to assign a foreman to your site."
          />
        </Panel>
      </AdminPage>
    );
  }

  const name = displayName(foreman);

  return (
    <AdminPage
      title={name}
      description="Your site's foreman"
      back={BACK}
    //   actions={
    //     <Group gap="sm">
    //       {foreman.phone && (
    //         <Button component="a" href={`tel:${foreman.phone}`} size="xs">
    //           Call
    //         </Button>
    //       )}
    //       {foreman.email && (
    //         <Button component="a" href={`mailto:${foreman.email}`} size="xs" variant="default">
    //           Email
    //         </Button>
    //       )}
    //     </Group>
    //   }
    >
      <Panel>
        <Group gap="md" wrap="nowrap">
          <Avatar color="yellow" radius="xl" size={64}>
            {initialsOf(foreman)}
          </Avatar>
          <Stack gap={2}>
            <Text fw={700} fz="xl">
              {name}
            </Text>
            <Text c="dimmed" size="sm">
              Site foreman
            </Text>
            <Group gap="xs" mt={4}>
              <Badge variant="dot" color={foreman.lastSignIn != null ? "green" : "yellow"}>
                {foreman.lastSignIn != null ? "Active" : "Invited"}
              </Badge>
            </Group>
          </Stack>
        </Group>
      </Panel>

      <Panel title="Contact and account">
        <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="lg">
          <Field label="Phone">
            {foreman.phone ? (
              <Anchor href={`tel:${foreman.phone}`} size="sm">
                {foreman.phone}
              </Anchor>
            ) : (
              <Text size="sm">—</Text>
            )}
          </Field>
          <Field label="Email">
            {foreman.email ? (
              <Anchor href={`mailto:${foreman.email}`} size="sm">
                {foreman.email}
              </Anchor>
            ) : (
              <Text size="sm">—</Text>
            )}
          </Field>
          <Field label="Last sign-in">
            <Text size="sm">
              {foreman.lastSignIn != null ? formatDateTime(new Date(foreman.lastSignIn)) : "Never"}
            </Text>
          </Field>
          <Field label="Account created">
            <Text size="sm">{formatDay(foreman.createdAt)}</Text>
          </Field>
        </SimpleGrid>
      </Panel>

      <SimpleGrid cols={{ base: 1, sm: 2 }}>
        <StatCard
          label="Reports submitted"
          value={foreman.reportCount}
          icon="reports"
          color="blue"
          href="/secretary/reports"
          linkText="View reports →"
        />
        <StatCard
          label="Last report"
          value={foreman.lastReportAt != null ? formatDay(new Date(foreman.lastReportAt)) : "None yet"}
          icon="check"
          color="green"
        />
      </SimpleGrid>
    </AdminPage>
  );
}