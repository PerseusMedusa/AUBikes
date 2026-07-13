"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { BookingStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { stripe } from "@/lib/stripe/server";
import { daysBetween } from "@/lib/format";

export type BookingFormState = { error?: string } | undefined;

export async function requestBooking(_prevState: BookingFormState, formData: FormData) {
  const session = await auth();
  if (!session?.user) {
    return { error: "You must be logged in to request a booking." };
  }

  const bikeId = String(formData.get("bikeId") ?? "");
  const startDate = String(formData.get("startDate") ?? "");
  const endDate = String(formData.get("endDate") ?? "");

  if (!bikeId || !startDate || !endDate) {
    return { error: "Please choose a start and end date." };
  }

  if (endDate < startDate) {
    return { error: "End date must be after the start date." };
  }

  const bike = await prisma.bike.findUnique({ where: { id: bikeId } });
  if (!bike || bike.listingType !== "RENT" || bike.pricePerDayCents == null) {
    return { error: "Bike not found." };
  }

  if (bike.ownerId === session.user.id) {
    return { error: "You can't book your own bike." };
  }

  const conflicts = await prisma.booking.findMany({
    where: {
      bikeId,
      status: { in: [BookingStatus.accepted, BookingStatus.paid] },
      startDate: { lte: new Date(endDate) },
      endDate: { gte: new Date(startDate) },
    },
    select: { id: true },
  });

  if (conflicts.length > 0) {
    return { error: "This bike is already booked for some of those dates." };
  }

  const days = daysBetween(startDate, endDate);
  const totalPriceCents = days * bike.pricePerDayCents;

  await prisma.booking.create({
    data: {
      bikeId,
      renterId: session.user.id,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      totalPriceCents,
    },
  });

  revalidatePath(`/bikes/${bikeId}`);
  redirect("/dashboard");
}

export async function respondToBooking(bookingId: string, status: BookingStatus) {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { bike: true },
  });

  if (!booking) {
    throw new Error("Booking not found");
  }

  if (booking.bike.ownerId !== session.user.id) {
    throw new Error("Only the bike owner can respond to this booking");
  }

  try {
    await prisma.booking.update({ where: { id: bookingId }, data: { status } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message.includes("bookings_no_overlap") || message.includes("exclusion constraint")) {
      throw new Error(
        "Those dates overlap with a booking you've already accepted for this bike.",
      );
    }
    throw err;
  }

  if (status === BookingStatus.accepted) {
    // These pending requests are now impossible to fulfill — decline them
    // automatically rather than leaving the owner to clean them up manually.
    await prisma.booking.updateMany({
      where: {
        bikeId: booking.bikeId,
        status: BookingStatus.pending,
        id: { not: bookingId },
        startDate: { lte: booking.endDate },
        endDate: { gte: booking.startDate },
      },
      data: { status: BookingStatus.declined },
    });
  }

  revalidatePath("/dashboard");
}

export async function cancelBooking(bookingId: string) {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking) {
    throw new Error("Booking not found");
  }

  if (booking.renterId !== session.user.id) {
    throw new Error("Only the renter can cancel this booking");
  }

  if (booking.status !== BookingStatus.pending && booking.status !== BookingStatus.accepted) {
    throw new Error("This booking can no longer be cancelled — contact the owner directly.");
  }

  await prisma.booking.update({
    where: { id: bookingId },
    data: { status: BookingStatus.cancelled },
  });

  revalidatePath("/dashboard");
}

export async function payForBooking(bookingId: string) {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { bike: true },
  });

  if (!booking) {
    throw new Error("Booking not found");
  }

  if (booking.renterId !== session.user.id) {
    throw new Error("Only the renter can pay for this booking");
  }

  if (booking.status !== BookingStatus.accepted) {
    throw new Error("This booking has not been accepted yet");
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const checkoutSession = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "usd",
          unit_amount: booking.totalPriceCents,
          product_data: {
            name: `Rental: ${booking.bike.title}`,
            description: `${booking.startDate.toISOString().slice(0, 10)} to ${booking.endDate
              .toISOString()
              .slice(0, 10)}`,
          },
        },
        quantity: 1,
      },
    ],
    success_url: `${siteUrl}/dashboard?paid=1`,
    cancel_url: `${siteUrl}/dashboard`,
    metadata: { type: "booking", bookingId },
  });

  await prisma.booking.update({
    where: { id: bookingId },
    data: { stripeCheckoutSessionId: checkoutSession.id },
  });

  return { url: checkoutSession.url! };
}
