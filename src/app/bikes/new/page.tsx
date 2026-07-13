"use client";

import { useActionState } from "react";
import { createBike } from "@/app/actions/bikes";
import { Input, Textarea, FieldError } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

export default function NewBikePage() {
  const [state, action, pending] = useActionState(createBike, undefined);

  return (
    <div className="mx-auto max-w-lg w-full px-4 sm:px-6 py-10 sm:py-16">
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">List a bike</h1>
      <Card className="p-6 sm:p-8">
        <form action={action} className="flex flex-col gap-4">
          <Input
            id="title"
            name="title"
            label="Title"
            required
            placeholder="Trek mountain bike, size M"
          />
          <Textarea
            id="description"
            name="description"
            label="Description"
            rows={3}
            placeholder="Great condition, front basket included."
          />
          <Input
            id="location"
            name="location"
            label="Campus location"
            required
            placeholder="North Dorms"
          />
          <Input
            id="pricePerDay"
            name="pricePerDay"
            label="Price per day (USD)"
            type="number"
            min="1"
            step="0.5"
            required
            placeholder="5"
          />
          <Input id="photo" name="photo" label="Photo" type="file" accept="image/*" />
          {state?.error && <FieldError>{state.error}</FieldError>}
          <Button type="submit" disabled={pending} className="w-full mt-2">
            {pending ? "Listing..." : "List bike"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
