import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import EditBikeForm from "@/components/EditBikeForm";
import type { Bike } from "@/lib/supabase/types";

export default async function EditBikePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: bike } = await supabase
    .from("bikes")
    .select("*")
    .eq("id", id)
    .single<Bike>();

  if (!bike) {
    notFound();
  }

  if (bike.owner_id !== user.id) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto max-w-lg w-full px-4 sm:px-6 py-10 sm:py-16">
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">Edit listing</h1>
      <EditBikeForm bike={bike} />
    </div>
  );
}
