import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { format, subDays } from "date-fns";
import { db } from "@/lib/db";
import { BackButton } from "@/components/navigation/back-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  MotionHoverLift,
  MotionPage,
  MotionStagger,
  MotionStaggerItem,
} from "@/components/ui/motion-primitives";
import { ArrowUpRight, CalendarClock, ShieldCheck, Sparkles, UserRoundCheck, Users } from "lucide-react";
import Link from "next/link";
import { GroupActions } from "./group-actions";

type Recommendation = {
  id: string;
  title: string;
  description: string;
  href: string;
  cta: string;
};

export default async function GroupsPage() {
  const { userId, sessionClaims } = await auth();
  if (!userId) redirect("/");

  const groups = await db.group.findMany({
    where: { members: { some: { userId } } },
    include: { _count: { select: { members: true } } },
    orderBy: { updatedAt: "desc" },
  });

  const now = new Date();
  const weekAgo = subDays(now, 7);
  const totalMembers = groups.reduce((sum, group) => sum + group._count.members, 0);
  const activeThisWeek = groups.filter((group) => group.updatedAt >= weekAgo).length;
  const averageMembers = groups.length === 0 ? 0 : Math.round(totalMembers / groups.length);
  const largestGroup = [...groups].sort((a, b) => b._count.members - a._count.members)[0];

  const claims = (sessionClaims ?? {}) as Record<string, unknown>;
  const firstName =
    (typeof claims.firstName === "string" && claims.firstName) ||
    (typeof claims.given_name === "string" && claims.given_name) ||
    "there";

  const recommendations: Recommendation[] = [];
  if (groups.length === 0) {
    recommendations.push({
      id: "first-group",
      title: "Create your first study group",
      description: "Collaborative study is not active yet. Start with one focused group this week.",
      href: "/dashboard",
      cta: "Open Dashboard",
    });
  }

  if (groups.length > 0 && averageMembers < 3) {
    recommendations.push({
      id: "expand-members",
      title: "Grow group member density",
      description: `Current average is ${averageMembers} members per group. Invite 1-2 peers to raise activity.`,
      href: "/subjects",
      cta: "Review Subjects",
    });
  }

  if (groups.length > 0 && activeThisWeek === 0) {
    recommendations.push({
      id: "reactivate",
      title: "Re-activate collaboration this week",
      description: "No group activity this week. Start one accountability checkpoint.",
      href: "/study-planner",
      cta: "Open Planner",
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      id: "steady",
      title: "Your collaboration baseline is healthy",
      description: "Maintain cadence and use groups for review sprints before exams.",
      href: "/exams",
      cta: "Check Exam Plan",
    });
  }

  const topRecommendations = recommendations.slice(0, 3);

  return (
    <MotionPage className="space-y-6 sm:space-y-8">
      <BackButton fallbackHref="/dashboard" />

      <MotionHoverLift>
        <Card className="relative overflow-hidden border-primary/30 bg-card/80">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(34rem_18rem_at_6%_0%,oklch(0.72_0.15_48/.2),transparent_65%),radial-gradient(30rem_18rem_at_100%_0%,oklch(0.62_0.1_166/.16),transparent_62%)]" />
          <CardContent className="relative flex flex-col gap-4 p-4 sm:gap-5 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:p-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="gap-1 bg-primary/15 text-primary">
                  <Sparkles className="h-3 w-3" />
                  Premium Group Hub
                </Badge>
                <Badge variant="outline">{format(now, "EEE, MMM d")}</Badge>
              </div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Study Groups, {firstName}</h1>
              <p className="text-sm text-muted-foreground">
                Keep accountability high with focused collaboration spaces and shared momentum.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Badge variant="secondary">{groups.length} groups</Badge>
                <Badge variant="secondary">{totalMembers} members connected</Badge>
                <Badge variant="secondary">{activeThisWeek} active this week</Badge>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <GroupActions />
              <Button asChild variant="outline">
                <Link href="/dashboard">
                  Go To Dashboard
                  <ArrowUpRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </MotionHoverLift>

      <MotionStagger className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Groups</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{groups.length}</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Members</CardTitle>
                <UserRoundCheck className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{totalMembers}</p>
                <p className="text-xs text-muted-foreground">avg {averageMembers} per group</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Largest Group</CardTitle>
                <ShieldCheck className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{largestGroup?._count.members ?? 0}</p>
                <p className="text-xs text-muted-foreground">{largestGroup?.name ?? "No groups yet"}</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Weekly Activity</CardTitle>
                <CalendarClock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{activeThisWeek}</p>
                <p className="text-xs text-muted-foreground">groups updated in 7 days</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>
      </MotionStagger>

      <MotionStagger className="grid gap-3 sm:gap-4 lg:grid-cols-3">
        <MotionStaggerItem className="lg:col-span-2">
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Adaptive Collaboration Guidance
                </CardTitle>
                <Badge variant="outline">Action Plan</Badge>
              </CardHeader>
              <CardContent className="space-y-2 sm:space-y-3">
                {topRecommendations.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card/60 p-2.5 sm:flex-row sm:items-center sm:justify-between sm:p-3"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.description}</p>
                    </div>
                    <Button asChild size="sm" variant="ghost">
                      <Link href={item.href}>
                        {item.cta}
                        <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Community Pulse</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-xl border border-border/70 bg-background/55 p-3">
                  <p className="text-xs text-muted-foreground">Consistency Score</p>
                  <p className="text-sm font-semibold">
                    {groups.length === 0 ? 0 : Math.min(100, Math.round(activeThisWeek * 20 + averageMembers * 10))}%
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">
                  Share invite codes from your cards to bring classmates into active study rooms.
                </p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>
      </MotionStagger>

      <MotionHoverLift>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Group Directory
            </CardTitle>
            <Badge variant="outline">{groups.length} groups</Badge>
          </CardHeader>
          <CardContent>
            {groups.length === 0 ? (
              <p className="py-10 text-center text-muted-foreground">
                No study groups yet. Use Create Group to launch your first one.
              </p>
            ) : (
              <MotionStagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {groups.map((group) => (
                  <MotionStaggerItem key={group.id}>
                    <MotionHoverLift className="h-full">
                      <Card className="h-full border-border/70 bg-gradient-to-br from-card via-card to-accent/15">
                        <CardHeader className="space-y-2">
                          <CardTitle className="line-clamp-1">{group.name}</CardTitle>
                          <Badge variant="outline" className="w-fit text-[11px]">
                            {group._count.members} members
                          </Badge>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <p className="text-sm text-muted-foreground">
                            {group.description || "No description provided yet."}
                          </p>
                          <div className="rounded-lg border border-border/70 bg-background/55 px-3 py-2">
                            <p className="text-xs text-muted-foreground">Invite Code</p>
                            <p className="font-mono text-xs">{group.inviteCode.slice(0, 8)}...</p>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Updated {format(group.updatedAt, "PPP")}
                          </p>
                        </CardContent>
                      </Card>
                    </MotionHoverLift>
                  </MotionStaggerItem>
                ))}
              </MotionStagger>
            )}
          </CardContent>
        </Card>
      </MotionHoverLift>
    </MotionPage>
  );
}
