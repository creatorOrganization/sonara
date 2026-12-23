"use client";

import React from "react";
import { CollectionItem } from "@/lib/mock-dashboard-data";
import { CollectionCover } from "@/components/dashboard/collections/collection-cover";
import { CollectionMetadata } from "@/components/dashboard/collections/collection-metadata";

interface CollectionHeroProps {
  collection: CollectionItem;
  sourceCount: number;
  uniqueTagCount: number;
}

export function CollectionHero({
  collection,
  sourceCount,
  uniqueTagCount,
}: CollectionHeroProps) {
  const hasCover = !!collection.coverType;

  return (
    <section
      className="relative w-full overflow-hidden rounded-lg border border-border/10 bg-card"
      aria-label={`Hero section for ${collection.name}`}
    >
      {/* Decorative cover band — absolutely positioned behind the content */}
      {hasCover ? (
        <div className="absolute inset-x-0 top-0 h-32 md:h-40 pointer-events-none">
          <CollectionCover
            collectionId={collection.publicId ?? collection.id}
            coverType={collection.coverType}
            coverValue={collection.coverValue}
            className="h-full w-full rounded-none border-none"
          />
          {/* Fade gradient so the cover blends into the card background */}
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-card" />
        </div>
      ) : (
        /* Neutral gradient fallback when there is no cover */
        <div className="absolute inset-x-0 top-0 h-32 md:h-40 pointer-events-none bg-gradient-to-br from-muted/60 via-secondary/20 to-transparent rounded-t-lg" />
      )}

      {/* Hero content — positioned relative so it sits above the cover band */}
      <div className="relative z-10 px-6 pb-6 pt-36 md:pt-44 sm:px-8">
        {/* Collection title */}
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground leading-tight">
          {collection.name}
        </h1>

        {/* Collection description */}
        {collection.description && (
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed max-w-2xl">
            {collection.description}
          </p>
        )}

        {/* Metadata chip row */}
        <div className="mt-4">
          <CollectionMetadata
            sourceCount={sourceCount}
            uniqueTagCount={uniqueTagCount}
            updatedAtTime={collection.updatedAtTime}
            createdAt={collection.createdAt}
          />
        </div>
      </div>
    </section>
  );
}
