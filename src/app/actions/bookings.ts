"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe/server";
import { daysBetween } from "@/lib/format";
import type { Bike, BookingStatus } from "@/lib/supabase/types";

export type BookingFormState = { error?: string } | undefined;

export async function requestBooking(_prevState: BookingFormState, formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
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

  const { data: bike, error: bikeError } = await supabase
    .from("bikes")
    .select("*")
    .eq("id", bikeId)
    .single<Bike>();

  if (bikeError || !bike) {
    return { error: "Bike not found." };
  }

  if (bike.owner_id === user.id) {
    return { error: "You can't book your own bike." };
  }

  const { data: conflicts } = await supabase
    .from("bookings")
    .select("id")
    .eq("bike_id", bikeId)
    .in("status", ["accepted", "paid"])
    .lte("start_date", endDate)
    .gte("end_date", startDate);

  if (conflicts && conflicts.length > 0) {
    return { error: "This bike is already booked for some of those dates." };
  }

  const days = daysBetween(startDate, endDate);
  const totalPriceCents = days * bike.price_per_day_cents;

  const { error } = await supabase.from("bookings").insert({
    bike_id: bikeId,
    renter_id: user.id,
    start_date: startDate,
    end_date: endDate,
    total_price_cents: totalPriceCents,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/bikes/${bikeId}`);
  redirect("/dashboard");
}

export async function respondToBooking(bookingId: string, status: BookingStatus) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const { data: booking, error: bookingError } = await supabase
    .from("bookings")
    .select("*, bikes(owner_id)")
    .eq("id", bookingId)
    .single();

  if (bookingError || !booking) {
    throw new Error("Booking not found");
  }

  const bike = booking.bikes as unknown as { owner_id: string };
  if (bike.owner_id !== user.id) {
    throw new Error("Only the bike owner can respond to this booking");
  }

  const { error } = await supabase
    .from("bookings")
    .update({ status })
    .eq("id", bookingId);

  if (error) {
    if (error.code === "23P01") {
      throw new Error(
        "Those dates overlap with a booking you've already accepted for this bike.",
      );
    }
    throw new Error(error.message);
  }

  if (status === "accepted") {
    // These pending requests are now impossible to fulfill — decline them
    // automatically rather than leaving the owner to clean them up manually.
    await supabase
      .from("bookings")
      .update({ status: "declined" })
      .eq("bike_id", booking.bike_id)
      .eq("status", "pending")
      .neq("id", bookingId)
      .lte("start_date", booking.end_date)
      .gte("end_date", booking.start_date);
  }

  revalidatePath("/dashboard");
}

export async function cancelBooking(bookingId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const { data: booking, error: bookingError } = await supabase
    .from("bookings")
    .select("renter_id, status")
    .eq("id", bookingId)
    .single();

  if (bookingError || !booking) {
    throw new Error("Booking not found");
  }

  if (booking.renter_id !== user.id) {
    throw new Error("Only the renter can cancel this booking");
  }

  if (booking.status !== "pending" && booking.status !== "accepted") {
    throw new Error("This booking can no longer be cancelled — contact the owner directly.");
  }

  const { error } = await supabase
    .from("bookings")
    .update({ status: "cancelled" })
    .eq("id", bookingId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/dashboard");
}

export async function payForBooking(bookingId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const { data: booking, error: bookingError } = await supabase
    .from("bookings")
    .select("*, bikes(*)")
    .eq("id", bookingId)
    .single();

  if (bookingError || !booking) {
    throw new Error("Booking not found");
  }

  if (booking.renter_id !== user.id) {
    throw new Error("Only the renter can pay for this booking");
  }

  if (booking.status !== "accepted") {
    throw new Error("This booking has not been accepted yet");
  }

  const bike = booking.bikes as unknown as Bike;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "usd",
          unit_amount: booking.total_price_cents,
          product_data: {
            name: `Rental: ${bike.title}`,
            description: `${booking.start_date} to ${booking.end_date}`,
          },
        },
        quantity: 1,
      },
    ],
    success_url: `${siteUrl}/dashboard?paid=1`,
    cancel_url: `${siteUrl}/dashboard`,
    metadata: { bookingId },
  });

  await supabase
    .from("bookings")
    .update({ stripe_checkout_session_id: session.id })
    .eq("id", bookingId);

  return { url: session.url! };
}
