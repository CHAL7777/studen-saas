import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Plus } from "lucide-react";
import { BackButton } from "@/components/navigation/back-button";

export default async function GroupsPage() {
  const { userId } = await auth();
  
  const groups = await db.group.findMany({
    where: { members: { some: { userId: userId! } } },
    include: { _count: { select: { members: true } } }
  });

  return (
    <div className="space-y-6">
      <BackButton fallbackHref="/dashboard" />
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold">Study Groups</h2>
        <Button>
          <Plus className="w-4 h-4 mr-2" /> Create Group
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {groups.map((group) => (
          <Card key={group.id} className="hover:border-primary transition cursor-pointer">
            <CardHeader>
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <Users size={16} />
                <span className="text-xs">{group._count.members} members</span>
              </div>
              <CardTitle>{group.name}</CardTitle>
              <CardDescription>{group.description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
