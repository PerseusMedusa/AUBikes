"use client";

import { useState, useTransition } from "react";
import { respondToBooking, payForBooking, cancelBooking } from "@/app/actions/bookings";
import Button from "@/components/ui/Button";
import { FieldError } from "@/components/ui/Field";
import type { BookingStatus } from "@/lib/supabase/types";

export function OwnerBookingActions({ bookingId }: { bookingId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function respond(status: BookingStatus) {
    setError(null);
    startTransition(async () => {
      try {
        await respondToBooking(bookingId, status);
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
        <Button
          variant="secondary"
          size="sm"
          disabled={isPending}
          onClick={() => respond("declined")}
        >
          Decline
        </Button>
      </div>
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}

export function PayButton({ bookingId }: { bookingId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function pay() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await payForBooking(bookingId);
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

export function CancelBookingButton({ bookingId }: { bookingId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function cancel() {
    setError(null);
    startTransition(async () => {
      try {
        await cancelBooking(bookingId);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <Button variant="danger" size="sm" disabled={isPending} onClick={cancel}>
        {isPending ? "Cancelling..." : "Cancel booking"}
      </Button>
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}
