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
);

const demoEmails = ["alice@school.edu", "bob@school.edu", "carol@school.edu"];

async function main() {
  const { data: list } = await supabase.auth.admin.listUsers();
  const demoUsers = list.users.filter((u) => demoEmails.includes(u.email));

  for (const user of demoUsers) {
    await supabase.from("bookings").delete().eq("renter_id", user.id);
    await supabase.from("bikes").delete().eq("owner_id", user.id);
    await supabase.auth.admin.deleteUser(user.id);
    console.log(`Removed ${user.email}`);
  }

  console.log("Demo data removed.");
}

main().then(() => process.exit(0)).catch((err) => {
  console.error(err);
  process.exit(1);
});
