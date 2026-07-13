"use server";

import { revalidatePath } from "next/cache";
import { DamageReportStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { uploadToR2 } from "@/lib/r2";

export type DamageFormState = { error?: string } | undefined;

export async function fileDamageReport(
  bookingId: string,
  _prevState: DamageFormState,
  formData: FormData,
) {
  const session = await auth();
  if (!session?.user) {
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

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { bike: true },
  });

  if (!booking) {
    return { error: "Booking not found." };
  }

  if (booking.bike.ownerId !== session.user.id) {
    return { error: "Only the bike owner can file a damage report." };
  }

  let photoUrl: string | null = null;

  if (photo && photo.size > 0) {
    try {
      photoUrl = await uploadToR2(photo, session.user.id);
    } catch (err) {
      return { error: `Photo upload failed: ${(err as Error).message}` };
    }
  }

  await prisma.damageReport.create({
    data: {
      bookingId,
      reportedById: session.user.id,
      description,
      estimatedCostCents: estimatedCost != null ? Math.round(estimatedCost * 100) : null,
      photoUrl,
    },
  });

  revalidatePath(`/bookings/${bookingId}`);
}

export async function setDamageReportStatus(
  reportId: string,
  bookingId: string,
  status: DamageReportStatus,
) {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const report = await prisma.damageReport.findUnique({
    where: { id: reportId },
    include: { booking: { include: { bike: true } } },
  });

  if (!report) {
    throw new Error("Report not found");
  }

  if (
    report.booking.renterId !== session.user.id &&
    report.booking.bike.ownerId !== session.user.id
  ) {
    throw new Error("You're not part of this booking.");
  }

  await prisma.damageReport.update({ where: { id: reportId }, data: { status } });

  revalidatePath(`/bookings/${bookingId}`);
}
