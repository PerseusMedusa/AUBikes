"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export type MessageFormState = { error?: string } | undefined;

export async function sendMessage(
  bookingId: string,
  _prevState: MessageFormState,
  formData: FormData,
) {
  const session = await auth();
  if (!session?.user) {
    return { error: "You must be logged in to send a message." };
  }

  const body = String(formData.get("body") ?? "").trim();
  if (!body) {
    return { error: "Message can't be empty." };
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { bike: true },
  });

  if (!booking) {
    return { error: "Booking not found." };
  }

  if (booking.renterId !== session.user.id && booking.bike.ownerId !== session.user.id) {
    return { error: "You're not part of this booking." };
  }

  await prisma.message.create({
    data: { bookingId, senderId: session.user.id, body },
  });

  revalidatePath(`/bookings/${bookingId}`);
}
