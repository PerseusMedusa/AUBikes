"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { uploadToR2 } from "@/lib/r2";

export type BikeFormState = { error?: string } | undefined;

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
  const session = await auth();
  if (!session?.user) {
    return { error: "You must be logged in to list a bike." };
  }

  const { title, description, location, pricePerDay, photo } = parseBikeFields(formData);

  if (!title || !location || !Number.isFinite(pricePerDay) || pricePerDay <= 0) {
    return { error: "Please fill in a title, location, and a valid daily price." };
  }

  let photoUrl: string | null = null;

  if (photo && photo.size > 0) {
    try {
      photoUrl = await uploadToR2(photo, session.user.id);
    } catch (err) {
      return { error: `Photo upload failed: ${(err as Error).message}` };
    }
  }

  await prisma.bike.create({
    data: {
      ownerId: session.user.id,
      title,
      description: description || null,
      location,
      pricePerDayCents: Math.round(pricePerDay * 100),
      photoUrl,
    },
  });

  revalidatePath("/bikes");
  redirect("/dashboard");
}

export async function updateBike(
  bikeId: string,
  _prevState: BikeFormState,
  formData: FormData,
) {
  const session = await auth();
  if (!session?.user) {
    return { error: "You must be logged in." };
  }

  const bike = await prisma.bike.findUnique({ where: { id: bikeId } });
  if (!bike || bike.ownerId !== session.user.id) {
    return { error: "You can only edit your own listings." };
  }

  const { title, description, location, pricePerDay, photo } = parseBikeFields(formData);

  if (!title || !location || !Number.isFinite(pricePerDay) || pricePerDay <= 0) {
    return { error: "Please fill in a title, location, and a valid daily price." };
  }

  let photoUrl = bike.photoUrl;

  if (photo && photo.size > 0) {
    try {
      photoUrl = await uploadToR2(photo, session.user.id);
    } catch (err) {
      return { error: `Photo upload failed: ${(err as Error).message}` };
    }
  }

  await prisma.bike.update({
    where: { id: bikeId },
    data: {
      title,
      description: description || null,
      location,
      pricePerDayCents: Math.round(pricePerDay * 100),
      photoUrl,
    },
  });

  revalidatePath("/bikes");
  revalidatePath(`/bikes/${bikeId}`);
  redirect("/dashboard");
}

export async function setBikeActive(bikeId: string, isActive: boolean) {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const bike = await prisma.bike.findUnique({ where: { id: bikeId } });
  if (!bike || bike.ownerId !== session.user.id) {
    throw new Error("You can only manage your own listings.");
  }

  await prisma.bike.update({ where: { id: bikeId }, data: { isActive } });

  revalidatePath("/bikes");
  revalidatePath("/dashboard");
}
