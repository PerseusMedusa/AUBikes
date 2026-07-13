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

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoSignUp: false } },
);

const DEMO_PASSWORD = "password123";

async function getOrCreateUser(email, fullName) {
  const { data: created, error } = await supabase.auth.admin.createUser({
    email,
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (created?.user) return created.user;

  if (error && !error.message.includes("already been registered")) {
    throw error;
  }

  const { data: list } = await supabase.auth.admin.listUsers();
  const existing = list.users.find((u) => u.email === email);
  if (!existing) throw new Error(`Could not find or create ${email}`);
  return existing;
}

async function main() {
  console.log("Creating demo users...");
  const alice = await getOrCreateUser("alice@school.edu", "Alice Nguyen");
  const bob = await getOrCreateUser("bob@school.edu", "Bob Martinez");
  const carol = await getOrCreateUser("carol@school.edu", "Carol Osei");
  console.log("Demo users ready:", { alice: alice.id, bob: bob.id, carol: carol.id });

  console.log("Clearing old demo data...");
  await supabase.from("bookings").delete().in("renter_id", [alice.id, bob.id, carol.id]);
  await supabase.from("bikes").delete().in("owner_id", [alice.id, bob.id, carol.id]);

  console.log("Creating bike listings...");
  const bikesToInsert = [
    {
      owner_id: alice.id,
      title: "Trek FX 2 Hybrid, size M",
      description:
        "Great for getting around campus fast. Lights included, tires pumped weekly.",
      location: "North Dorms",
      price_per_day_cents: 500,
      photo_url:
        "https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=800&q=80",
    },
    {
      owner_id: alice.id,
      title: "Cannondale Quick CX 3",
      description: "Lightweight commuter bike, barely used this semester.",
      location: "West Campus",
      price_per_day_cents: 700,
      photo_url:
        "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=800&q=80",
    },
    {
      owner_id: bob.id,
      title: "Beach cruiser, single speed",
      description: "Comfy and simple. Perfect for short rides to class.",
      location: "South Quad",
      price_per_day_cents: 400,
      photo_url:
        "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800&q=80",
    },
    {
      owner_id: bob.id,
      title: "Giant Escape 3 Disc",
      description: "Disc brakes, rack on the back for carrying bags.",
      location: "North Dorms",
      price_per_day_cents: 600,
      photo_url:
        "https://images.unsplash.com/photo-1502744688674-c619d1586c9e?w=800&q=80",
    },
  ];

  const { data: bikes, error: bikeError } = await supabase
    .from("bikes")
    .insert(bikesToInsert)
    .select();

  if (bikeError) throw bikeError;
  console.log(`Inserted ${bikes.length} bikes`);

  const cruiser = bikes.find((b) => b.title.startsWith("Beach cruiser"));
  const trek = bikes.find((b) => b.title.startsWith("Trek"));
  const giant = bikes.find((b) => b.title.startsWith("Giant"));

  console.log("Creating example bookings (carol renting from alice/bob)...");
  const bookingsToInsert = [
    {
      bike_id: cruiser.id,
      renter_id: carol.id,
      start_date: "2026-07-10",
      end_date: "2026-07-12",
      status: "pending",
      total_price_cents: cruiser.price_per_day_cents * 3,
    },
    {
      bike_id: trek.id,
      renter_id: carol.id,
      start_date: "2026-07-15",
      end_date: "2026-07-16",
      status: "accepted",
      total_price_cents: trek.price_per_day_cents * 2,
    },
    {
      bike_id: giant.id,
      renter_id: carol.id,
      start_date: "2026-06-20",
      end_date: "2026-06-22",
      status: "paid",
      total_price_cents: giant.price_per_day_cents * 3,
    },
  ];

  const { error: bookingError } = await supabase.from("bookings").insert(bookingsToInsert);
  if (bookingError) throw bookingError;

  console.log("\nSeed complete. Demo accounts (all use password: password123):");
  console.log("  alice@school.edu  — owns 2 bikes, has an incoming pending request");
  console.log("  bob@school.edu    — owns 2 bikes, has an incoming accepted request");
  console.log("  carol@school.edu  — renter with a pending, an accepted, and a paid booking");
}

main().then(() => process.exit(0)).catch((err) => {
  console.error(err);
  process.exit(1);
});
