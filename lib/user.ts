import { db } from "@/lib/db";

export async function ensureDbUser(clerkId: string) {
  return db.user.upsert({
    where: { clerkId },
    update: {},
    create: {
      clerkId,
      // Clerk auth in these routes does not always include user email.
      // Keep this unique and deterministic so upsert never conflicts.
      email: `${clerkId}@clerk.local`,
    },
  });
}
