import Image from "next/image";
import Link from "next/link";
import type { CreativeHighlightsPayload } from "@/lib/creative-highlights";

function HighlightItem({
  item,
}: {
  item: NonNullable<CreativeHighlightsPayload["melhorVideo"]>;
}) {
  return (
    <Link
      href="/criativos"
      className="flex gap-3 rounded-lg border border-arco/15 bg-[#14082a]/50 p-3 transition-colors hover:border-arco/35"
    >
      {item.thumbnailUrl ? (
        <Image
          src={item.thumbnailUrl}
          alt=""
          width={72}
          height={48}
          className="h-12 w-[4.5rem] shrink-0 rounded-md object-cover ring-1 ring-arco/25"
          style={{ width: "4.5rem", height: "3rem" }}
          unoptimized
        />
      ) : (
        <div className="flex h-12 w-[4.5rem] shrink-0 items-center justify-center rounded-md bg-arco/15 text-xs text-violet-300/50">
          AD
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-arco-light">
          {item.title}
        </p>
        <p className="mt-0.5 text-lg font-semibold text-white">{item.metric}</p>
        <p className="truncate text-sm font-medium text-violet-100">
          {item.creativeName}
        </p>
        <p className="truncate text-xs text-violet-300/55">{item.campaignName}</p>
        {item.detail && (
          <p className="mt-1 line-clamp-2 text-xs text-violet-200/70">
            {item.detail}
          </p>
        )}
      </div>
    </Link>
  );
}

export function CreativeHighlightsPanel({
  highlights,
}: {
  highlights: CreativeHighlightsPayload;
}) {
  const items = [
    highlights.melhorVideo,
    highlights.melhorCopy,
    highlights.melhorCta,
    highlights.maisLucrativo,
  ].filter(Boolean) as NonNullable<CreativeHighlightsPayload["melhorVideo"]>[];

  if (items.length === 0) return null;

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-white">
          Destaques de criativos
        </h2>
        <Link
          href="/criativos"
          className="text-sm font-medium text-arco-light hover:text-white"
        >
          Ver ranking →
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => (
          <HighlightItem key={item.key} item={item} />
        ))}
      </div>
    </section>
  );
}
