"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { setBikeActive } from "@/app/actions/bikes";
import Button from "@/components/ui/Button";
import { FieldError } from "@/components/ui/Field";

export default function BikeListingActions({
  bikeId,
  isActive,
}: {
  bikeId: string;
  isActive: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function toggleActive() {
    setError(null);
    startTransition(async () => {
      try {
        await setBikeActive(bikeId, !isActive);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        <Link href={`/bikes/${bikeId}/edit`}>
          <Button variant="secondary" size="sm">
            Edit
          </Button>
        </Link>
        <Button variant="secondary" size="sm" disabled={isPending} onClick={toggleActive}>
          {isActive ? "Deactivate" : "Reactivate"}
        </Button>
      </div>
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}
