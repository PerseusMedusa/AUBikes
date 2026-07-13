"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { DamageReportStatus } from "@/lib/supabase/types";

export type DamageFormState = { error?: string } | undefined;

export async function fileDamageReport(
  bookingId: string,
  _prevState: DamageFormState,
  formData: FormData,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be logged in." };
  }

  const description = String(formData.get("description") ?? "").trim();
  const costRaw = formData.get("estimatedCost");
  const estimatedCost = costRaw ? Number(costRaw) : null;
  const photo = formData.get("photo") as File | null;

  if (!description) {
    return { error: "Please describe the issue." };
  }

  if (costRaw && (!Number.isFinite(estimatedCost) || (estimatedCost as number) < 0)) {
    return { error: "Estimated cost must be a valid number." };
  }

  let photoUrl: string | null = null;

  if (photo && photo.size > 0) {
    const ext = photo.name.split(".").pop();
    const path = `${user.id}/${randomUUID()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("bike-photos")
      .upload(path, photo);

    if (uploadError) {
      return { error: `Photo upload failed: ${uploadError.message}` };
    }

    photoUrl = supabase.storage.from("bike-photos").getPublicUrl(path).data.publicUrl;
  }

  const { error } = await supabase.from("damage_reports").insert({
    booking_id: bookingId,
    reported_by: user.id,
    description,
    estimated_cost_cents: estimatedCost != null ? Math.round(estimatedCost * 100) : null,
    photo_url: photoUrl,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/bookings/${bookingId}`);
}

export async function setDamageReportStatus(
  reportId: string,
  bookingId: string,
  status: DamageReportStatus,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const { error } = await supabase
    .from("damage_reports")
    .update({ status })
    .eq("id", reportId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/bookings/${bookingId}`);
}
