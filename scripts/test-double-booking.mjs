import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((line) => line.includes("="))
    .map((line) => {
      const idx = line.indexOf("=");
      return [line.slice(0, idx).trim(), line.slice(idx + 1).trim()];
    }),
);

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

const testEmails = {
  owner: "test-owner-doublebooking@example.com",
  renterA: "test-rentera-doublebooking@example.com",
  renterB: "test-renterb-doublebooking@example.com",
};

async function createUser(email) {
  const { data } = await supabase.auth.admin.createUser({
    email,
    password: "password123",
    email_confirm: true,
  });
  return data.user;
}

async function cleanup(userIds) {
  await supabase.from("bookings").delete().in("renter_id", userIds);
  await supabase.from("bikes").delete().in("owner_id", userIds);
  for (const id of userIds) {
    await supabase.auth.admin.deleteUser(id).catch(() => {});
  }
}

async function main() {
  console.log("Creating temp test users...");
  const owner = await createUser(testEmails.owner);
  const renterA = await createUser(testEmails.renterA);
  const renterB = await createUser(testEmails.renterB);
  const userIds = [owner.id, renterA.id, renterB.id];

  try {
    console.log("Creating test bike...");
    const { data: bike, error: bikeError } = await supabase
      .from("bikes")
      .insert({
        owner_id: owner.id,
        title: "TEST BIKE (double-booking check)",
        location: "Test Location",
        price_per_day_cents: 500,
      })
      .select()
      .single();
    if (bikeError) throw bikeError;

    console.log("Creating two overlapping pending bookings...");
    const { data: bookingA, error: bookingAError } = await supabase
      .from("bookings")
      .insert({
        bike_id: bike.id,
        renter_id: renterA.id,
        start_date: "2026-08-01",
        end_date: "2026-08-05",
        total_price_cents: 2500,
      })
      .select()
      .single();
    if (bookingAError) throw bookingAError;

    const { data: bookingB, error: bookingBError } = await supabase
      .from("bookings")
      .insert({
        bike_id: bike.id,
        renter_id: renterB.id,
        start_date: "2026-08-03",
        end_date: "2026-08-07",
        total_price_cents: 2500,
      })
      .select()
      .single();
    if (bookingBError) throw bookingBError;

    console.log("Accepting booking A (should succeed)...");
    const { error: acceptAError } = await supabase
      .from("bookings")
      .update({ status: "accepted" })
      .eq("id", bookingA.id);

    if (acceptAError) {
      console.log("❌ FAIL: accepting booking A should have succeeded but got:", acceptAError.message);
    } else {
      console.log("✅ Booking A accepted successfully");
    }

    console.log("Accepting booking B, which overlaps A's dates (should be BLOCKED)...");
    const { error: acceptBError } = await supabase
      .from("bookings")
      .update({ status: "accepted" })
      .eq("id", bookingB.id);

    if (acceptBError && acceptBError.code === "23P01") {
      console.log("✅ PASS: database correctly rejected the overlapping accept");
      console.log("   error code:", acceptBError.code, "-", acceptBError.message);
    } else if (acceptBError) {
      console.log("⚠️  Blocked, but with an unexpected error code:", acceptBError.code, acceptBError.message);
    } else {
      console.log("❌ FAIL: booking B was accepted despite overlapping booking A — constraint did not work!");
    }
  } finally {
    console.log("\nCleaning up test data...");
    await cleanup(userIds);
    console.log("Done. No test data left behind.");
  }
}

main().then(() => process.exit(0)).catch((err) => {
  console.error(err);
  process.exit(1);
});
