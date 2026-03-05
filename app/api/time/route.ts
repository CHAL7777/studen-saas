import { NextRequest, NextResponse } from "next/server";

type ParsedClientTime = {
  epochMs: number;
  iso: string;
  raw: string;
  source: "query" | "header";
};

const parseClientTime = (req: NextRequest): ParsedClientTime | null => {
  const queryValue = req.nextUrl.searchParams.get("clientTime");
  const headerValue = req.headers.get("x-client-time");
  const raw = queryValue ?? headerValue;

  if (!raw) {
    return null;
  }

  const source: ParsedClientTime["source"] = queryValue ? "query" : "header";
  let epochMs: number;

  if (/^\d+$/.test(raw)) {
    const numeric = Number(raw);
    if (!Number.isFinite(numeric)) {
      return null;
    }

    // Treat 10-digit values as epoch seconds and 13-digit as epoch milliseconds.
    epochMs = raw.length <= 10 ? numeric * 1000 : numeric;
  } else {
    const parsed = Date.parse(raw);
    if (Number.isNaN(parsed)) {
      return null;
    }
    epochMs = parsed;
  }

  return {
    epochMs,
    iso: new Date(epochMs).toISOString(),
    raw,
    source,
  };
};

export async function GET(req: NextRequest) {
  const now = new Date();
  const serverEpochMs = now.getTime();
  const client = parseClientTime(req);

  const skewMs = client ? client.epochMs - serverEpochMs : null;
  const skewDirection =
    skewMs === null
      ? null
      : skewMs > 0
        ? "client_ahead"
        : skewMs < 0
          ? "client_behind"
          : "in_sync";

  return NextResponse.json({
    server: {
      epochMs: serverEpochMs,
      iso: now.toISOString(),
      utc: now.toUTCString(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
    client,
    skew: {
      ms: skewMs,
      seconds: skewMs === null ? null : Number((skewMs / 1000).toFixed(3)),
      absoluteMs: skewMs === null ? null : Math.abs(skewMs),
      direction: skewDirection,
    },
  });
}
