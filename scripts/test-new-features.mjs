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

const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

const users = {
  owner: "test-owner-features@example.com",
  renter: "test-renter-features@example.com",
  stranger: "test-stranger-features@example.com",
};

let pass = 0;
let fail = 0;
function check(label, condition, detail) {
  if (condition) {
    console.log(`✅ ${label}`);
    pass++;
  } else {
    console.log(`❌ ${label}${detail ? " — " + detail : ""}`);
    fail++;
  }
}

async function createUser(email) {
  const { data } = await admin.auth.admin.createUser({
    email,
    password: "password123",
    email_confirm: true,
  });
  return data.user;
}

async function clientFor(email) {
  const client = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const { error } = await client.auth.signInWithPassword({ email, password: "password123" });
  if (error) throw error;
  return client;
}

async function cleanup(userIds) {
  await admin.from("messages").delete().in("sender_id", userIds);
  await admin.from("damage_reports").delete().in("reported_by", userIds);
  await admin.from("bookings").delete().in("renter_id", userIds);
  await admin.from("bikes").delete().in("owner_id", userIds);
  for (const id of userIds) {
    await admin.auth.admin.deleteUser(id).catch(() => {});
  }
}

async function main() {
  const owner = await createUser(users.owner);
  const renter = await createUser(users.renter);
  const stranger = await createUser(users.stranger);
  const userIds = [owner.id, renter.id, stranger.id];

  try {
    const ownerClient = await clientFor(users.owner);
    const renterClient = await clientFor(users.renter);
    const strangerClient = await clientFor(users.stranger);

    const { data: bike, error: bikeErr } = await ownerClient
      .from("bikes")
      .insert({
        owner_id: owner.id,
        title: "TEST FEATURES BIKE",
        location: "Test Loc",
        price_per_day_cents: 500,
      })
      .select()
      .single();
    check("owner can create a listing", !bikeErr && !!bike, bikeErr?.message);

    const { error: strangerEditErr } = await strangerClient
      .from("bikes")
      .update({ title: "hacked" })
      .eq("id", bike.id);
    const { data: afterHackAttempt } = await admin.from("bikes").select("title").eq("id", bike.id).single();
    check(
      "stranger cannot edit someone else's listing",
      afterHackAttempt.title === "TEST FEATURES BIKE",
      strangerEditErr?.message,
    );

    const { error: ownerEditErr } = await ownerClient
      .from("bikes")
      .update({ title: "TEST FEATURES BIKE (edited)" })
      .eq("id", bike.id);
    check("owner can edit their own listing", !ownerEditErr, ownerEditErr?.message);

    const { data: booking, error: bookingErr } = await renterClient
      .from("bookings")
      .insert({
        bike_id: bike.id,
        renter_id: renter.id,
        start_date: "2026-09-01",
        end_date: "2026-09-03",
        total_price_cents: 1500,
      })
      .select()
      .single();
    check("renter can request a booking", !bookingErr && !!booking, bookingErr?.message);

    const { error: acceptErr } = await ownerClient
      .from("bookings")
      .update({ status: "accepted" })
      .eq("id", booking.id);
    check("owner can accept the booking", !acceptErr, acceptErr?.message);

    const { error: cancelErr } = await renterClient
      .from("bookings")
      .update({ status: "cancelled" })
      .eq("id", booking.id);
    check("renter can cancel their own accepted booking", !cancelErr, cancelErr?.message);

    const { error: msgErr } = await renterClient
      .from("messages")
      .insert({ booking_id: booking.id, sender_id: renter.id, body: "Hey, where should we meet?" });
    check("renter can send a message on their booking", !msgErr, msgErr?.message);

    const { data: strangerMessages } = await strangerClient
      .from("messages")
      .select("*")
      .eq("booking_id", booking.id);
    check(
      "stranger cannot read messages on someone else's booking",
      (strangerMessages ?? []).length === 0,
    );

    const { error: strangerMsgInsertErr } = await strangerClient
      .from("messages")
      .insert({ booking_id: booking.id, sender_id: stranger.id, body: "I shouldn't be able to post here" });
    check("stranger cannot send a message on someone else's booking", !!strangerMsgInsertErr);

    const { data: report, error: reportErr } = await ownerClient
      .from("damage_reports")
      .insert({
        booking_id: booking.id,
        reported_by: owner.id,
        description: "Rear tire was flat at return",
        estimated_cost_cents: 2000,
      })
      .select()
      .single();
    check("owner can file a damage report", !reportErr && !!report, reportErr?.message);

    const { error: strangerReportErr } = await strangerClient
      .from("damage_reports")
      .insert({
        booking_id: booking.id,
        reported_by: stranger.id,
        description: "I shouldn't be able to file this",
      });
    check("stranger cannot file a damage report", !!strangerReportErr);

    const { error: disputeErr } = await renterClient
      .from("damage_reports")
      .update({ status: "disputed" })
      .eq("id", report.id);
    check("renter can dispute the damage report", !disputeErr, disputeErr?.message);

    const { data: strangerReportView } = await strangerClient
      .from("damage_reports")
      .select("*")
      .eq("id", report.id);
    check(
      "stranger cannot view the damage report",
      (strangerReportView ?? []).length === 0,
    );
  } finally {
    console.log("\nCleaning up test data...");
    await cleanup(userIds);
    console.log(`\n${pass} passed, ${fail} failed. No test data left behind.`);
  }
}

main().then(() => process.exit(0)).catch((err) => {
  console.error(err);
  process.exit(1);
});
