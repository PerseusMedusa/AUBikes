"use client";

import { useActionState } from "react";
import { updateBike } from "@/app/actions/bikes";
import { Input, Textarea, FieldError } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import type { Bike } from "@prisma/client";

export default function EditBikeForm({ bike }: { bike: Bike }) {
  const updateBikeWithId = updateBike.bind(null, bike.id);
  const [state, action, pending] = useActionState(updateBikeWithId, undefined);
  const isSale = bike.listingType === "SALE";

  return (
    <Card className="p-6 sm:p-8">
      <p className="text-xs text-gray-500 mb-4">
        Listed {isSale ? "for sale" : "for rent"} &mdash; the listing type can&apos;t be changed
        after creation.
      </p>
      <form action={action} className="flex flex-col gap-4">
        <Input id="title" name="title" label="Title" required defaultValue={bike.title} />
        <Textarea
          id="description"
          name="description"
          label="Description"
          rows={3}
          defaultValue={bike.description ?? ""}
        />
        <Input
          id="location"
          name="location"
          label="Campus location"
          required
          defaultValue={bike.location}
        />
        {isSale ? (
          <Input
            id="salePrice"
            name="salePrice"
            label="Sale price (USD)"
            type="number"
            min="1"
            step="0.5"
            required
            defaultValue={((bike.salePriceCents ?? 0) / 100).toString()}
          />
        ) : (
          <Input
            id="pricePerDay"
            name="pricePerDay"
            label="Price per day (USD)"
            type="number"
            min="1"
            step="0.5"
            required
            defaultValue={((bike.pricePerDayCents ?? 0) / 100).toString()}
          />
        )}
        <Input id="photo" name="photo" label="Replace photo (optional)" type="file" accept="image/*" />
        {state?.error && <FieldError>{state.error}</FieldError>}
        <Button type="submit" disabled={pending} className="w-full mt-2">
          {pending ? "Saving..." : "Save changes"}
        </Button>
      </form>
    </Card>
  );
}
