import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatCents } from "@/lib/format";
import BookingForm from "@/components/BookingForm";
import Card from "@/components/ui/Card";
import type { Bike } from "@/lib/supabase/types";

export default async function BikeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: bike } = await supabase
    .from("bikes")
    .select("*")
    .eq("id", id)
    .single<Bike>();

  if (!bike) {
    notFound();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="mx-auto max-w-3xl w-full px-4 sm:px-6 py-10 sm:py-12">
      <Link href="/bikes" className="text-sm text-gray-500 hover:text-gray-700">
        ← Back to browse
      </Link>

      <div className="aspect-video bg-gray-100 rounded-xl overflow-hidden flex items-center justify-center text-gray-400 mt-4 mb-6">
        {bike.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={bike.photo_url}
            alt={bike.title}
            className="w-full h-full object-cover"
          />
        ) : (
          "No photo"
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{bike.title}</h1>
          <p className="text-gray-500 mt-1">📍 {bike.location}</p>
        </div>
        <p className="text-xl font-semibold text-teal-700 whitespace-nowrap">
          {formatCents(bike.price_per_day_cents)}{" "}
          <span className="text-sm font-normal text-gray-500">/ day</span>
        </p>
      </div>

      {bike.description && (
        <p className="mt-4 text-gray-700 leading-relaxed">{bike.description}</p>
      )}

      <div className="mt-8">
        {!user ? (
          <Card className="px-5 py-4 text-sm text-gray-600">
            <Link href="/login" className="text-teal-700 font-medium hover:underline">
              Log in
            </Link>{" "}
            to request this bike.
          </Card>
        ) : user.id === bike.owner_id ? (
          <Card className="px-5 py-4 text-sm text-gray-600 flex items-center justify-between">
            This is your own listing.
            <Link href={`/bikes/${bike.id}/edit`} className="text-teal-700 font-medium hover:underline">
              Edit
            </Link>
          </Card>
        ) : (
          <BookingForm bikeId={bike.id} />
        )}
      </div>
    </div>
  );
}
