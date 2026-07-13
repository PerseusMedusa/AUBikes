"use client";

import { useActionState } from "react";
import { requestBooking } from "@/app/actions/bookings";
import { Input, FieldError } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

export default function BookingForm({ bikeId }: { bikeId: string }) {
  const [state, action, pending] = useActionState(requestBooking, undefined);

  return (
    <Card className="p-5">
      <h2 className="font-medium text-gray-900 mb-4">Request this bike</h2>
      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="bikeId" value={bikeId} />
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input id="startDate" name="startDate" type="date" label="Start date" required />
          </div>
          <div className="flex-1">
            <Input id="endDate" name="endDate" type="date" label="End date" required />
          </div>
        </div>
        {state?.error && <FieldError>{state.error}</FieldError>}
        <Button type="submit" disabled={pending} className="w-full sm:w-auto">
          {pending ? "Requesting..." : "Request to book"}
        </Button>
      </form>
    </Card>
  );
}
