"use client";

import { useActionState } from "react";
import { requestPurchase } from "@/app/actions/purchases";
import { FieldError } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

export default function PurchaseForm({ bikeId }: { bikeId: string }) {
  const [state, action, pending] = useActionState(requestPurchase, undefined);

  return (
    <Card className="p-5">
      <h2 className="font-medium text-gray-900 mb-1">Buy this bike</h2>
      <p className="text-sm text-gray-500 mb-4">
        Pay through AUBikes now, or arrange to pay the seller in person.
      </p>
      <form action={action} className="flex flex-col sm:flex-row gap-3">
        <input type="hidden" name="bikeId" value={bikeId} />
        <Button
          type="submit"
          name="paymentMethod"
          value="online"
          disabled={pending}
          className="flex-1"
        >
          Buy online
        </Button>
        <Button
          type="submit"
          variant="secondary"
          name="paymentMethod"
          value="in_person"
          disabled={pending}
          className="flex-1"
        >
          {pending ? "Requesting..." : "Request in-person purchase"}
        </Button>
      </form>
      {state?.error && (
        <div className="mt-3">
          <FieldError>{state.error}</FieldError>
        </div>
      )}
    </Card>
  );
}
