"use client";

import { useState, useTransition } from "react";
import {
  respondToPurchase,
  payForPurchase,
  cancelPurchase,
  markPurchaseCompleted,
} from "@/app/actions/purchases";
import Button from "@/components/ui/Button";
import { FieldError } from "@/components/ui/Field";
import type { PurchaseStatus } from "@prisma/client";

export function OwnerPurchaseActions({ purchaseId }: { purchaseId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function respond(status: PurchaseStatus) {
    setError(null);
    startTransition(async () => {
      try {
        await respondToPurchase(purchaseId, status);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        <Button variant="primary" size="sm" disabled={isPending} onClick={() => respond("accepted")}>
          Accept
        </Button>
        <Button variant="secondary" size="sm" disabled={isPending} onClick={() => respond("declined")}>
          Decline
        </Button>
      </div>
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}

export function PurchasePayButton({ purchaseId }: { purchaseId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function pay() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await payForPurchase(purchaseId);
        window.location.href = result.url;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <Button size="sm" disabled={isPending} onClick={pay}>
        {isPending ? "Redirecting..." : "Pay now"}
      </Button>
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}

export function CancelPurchaseButton({ purchaseId }: { purchaseId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function cancel() {
    setError(null);
    startTransition(async () => {
      try {
        await cancelPurchase(purchaseId);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <Button variant="danger" size="sm" disabled={isPending} onClick={cancel}>
        {isPending ? "Cancelling..." : "Cancel"}
      </Button>
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}

export function MarkCompletedButton({ purchaseId }: { purchaseId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function complete() {
    setError(null);
    startTransition(async () => {
      try {
        await markPurchaseCompleted(purchaseId);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <Button size="sm" disabled={isPending} onClick={complete}>
        {isPending ? "Saving..." : "Mark as picked up / paid in person"}
      </Button>
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}
