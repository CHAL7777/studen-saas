import { PrismaClient } from "@prisma/client";

declare global {
  var prisma: PrismaClient | undefined;
}

const getPrismaClient = (): PrismaClient => {
  if (!globalThis.prisma) {
    const accelerateUrl = process.env.PRISMA_ACCELERATE_URL;
    const databaseUrl = process.env.DATABASE_URL;

    if (!accelerateUrl && !databaseUrl) {
      throw new Error(
        "Missing Prisma connection URL. Set DATABASE_URL (direct DB) or PRISMA_ACCELERATE_URL (Prisma Accelerate)."
      );
    }

    if (accelerateUrl) {
      globalThis.prisma = new PrismaClient({ accelerateUrl });
    } else {
      globalThis.prisma = new PrismaClient();
    }
  }

  return globalThis.prisma as PrismaClient;
};

export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrismaClient();
    const value = client[prop as keyof PrismaClient];

    if (typeof value === "function") {
      return value.bind(client);
    }

    return value;
  },
});
