"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type MessageFormState = { error?: string } | undefined;

export async function sendMessage(
  bookingId: string,
  _prevState: MessageFormState,
  formData: FormData,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be logged in to send a message." };
  }

  const body = String(formData.get("body") ?? "").trim();
  if (!body) {
    return { error: "Message can't be empty." };
  }

  const { error } = await supabase.from("messages").insert({
    booking_id: bookingId,
    sender_id: user.id,
    body,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/bookings/${bookingId}`);
}
