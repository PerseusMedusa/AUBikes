"use server";

import { randomUUID } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export type BikeFormState = { error?: string } | undefined;

async function uploadBikePhoto(supabase: SupabaseClient, userId: string, photo: File) {
  const ext = photo.name.split(".").pop();
  const path = `${userId}/${randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("bike-photos").upload(path, photo);

  if (error) {
    return { error: `Photo upload failed: ${error.message}` };
  }

  return { url: supabase.storage.from("bike-photos").getPublicUrl(path).data.publicUrl };
}

function parseBikeFields(formData: FormData) {
  return {
    title: String(formData.get("title") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    location: String(formData.get("location") ?? "").trim(),
    pricePerDay: Number(formData.get("pricePerDay")),
    photo: formData.get("photo") as File | null,
  };
}

export async function createBike(_prevState: BikeFormState, formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be logged in to list a bike." };
  }

  const { title, description, location, pricePerDay, photo } = parseBikeFields(formData);

  if (!title || !location || !Number.isFinite(pricePerDay) || pricePerDay <= 0) {
    return { error: "Please fill in a title, location, and a valid daily price." };
  }

  let photoUrl: string | null = null;

  if (photo && photo.size > 0) {
    const result = await uploadBikePhoto(supabase, user.id, photo);
    if ("error" in result) return { error: result.error };
    photoUrl = result.url;
  }

  const { error } = await supabase.from("bikes").insert({
    owner_id: user.id,
    title,
    description: description || null,
    location,
    price_per_day_cents: Math.round(pricePerDay * 100),
    photo_url: photoUrl,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/bikes");
  redirect("/dashboard");
}

export async function updateBike(
  bikeId: string,
  _prevState: BikeFormState,
  formData: FormData,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be logged in." };
  }

  const { data: bike } = await supabase
    .from("bikes")
    .select("owner_id, photo_url")
    .eq("id", bikeId)
    .single();

  if (!bike || bike.owner_id !== user.id) {
    return { error: "You can only edit your own listings." };
  }

  const { title, description, location, pricePerDay, photo } = parseBikeFields(formData);

  if (!title || !location || !Number.isFinite(pricePerDay) || pricePerDay <= 0) {
    return { error: "Please fill in a title, location, and a valid daily price." };
  }

  let photoUrl = bike.photo_url as string | null;

  if (photo && photo.size > 0) {
    const result = await uploadBikePhoto(supabase, user.id, photo);
    if ("error" in result) return { error: result.error };
    photoUrl = result.url;
  }

  const { error } = await supabase
    .from("bikes")
    .update({
      title,
      description: description || null,
      location,
      price_per_day_cents: Math.round(pricePerDay * 100),
      photo_url: photoUrl,
    })
    .eq("id", bikeId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/bikes");
  revalidatePath(`/bikes/${bikeId}`);
  redirect("/dashboard");
}

export async function setBikeActive(bikeId: string, isActive: boolean) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const { data: bike } = await supabase
    .from("bikes")
    .select("owner_id")
    .eq("id", bikeId)
    .single();

  if (!bike || bike.owner_id !== user.id) {
    throw new Error("You can only manage your own listings.");
  }

  const { error } = await supabase
    .from("bikes")
    .update({ is_active: isActive })
    .eq("id", bikeId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/bikes");
  revalidatePath("/dashboard");
}
