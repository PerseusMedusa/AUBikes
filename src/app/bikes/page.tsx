import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatCents } from "@/lib/format";
import Card from "@/components/ui/Card";
import type { Bike } from "@/lib/supabase/types";

export default async function BrowseBikesPage() {
  const supabase = await createClient();
  const { data: bikes } = await supabase
    .from("bikes")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .returns<Bike[]>();

  return (
    <div className="mx-auto max-w-5xl w-full px-4 sm:px-6 py-10 sm:py-12">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">Available bikes</h1>
        <p className="text-sm text-gray-500 mt-1">
          {bikes?.length ?? 0} bike{bikes?.length === 1 ? "" : "s"} listed by students
        </p>
      </div>
      {!bikes || bikes.length === 0 ? (
        <Card className="px-6 py-12 text-center">
          <p className="text-gray-600">
            No bikes listed yet.{" "}
            <Link href="/bikes/new" className="text-teal-700 font-medium hover:underline">
              Be the first to list one.
            </Link>
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {bikes.map((bike) => (
            <Link key={bike.id} href={`/bikes/${bike.id}`}>
              <Card className="overflow-hidden h-full hover:shadow-md hover:border-gray-300 transition-all">
                <div className="aspect-video bg-gray-100 flex items-center justify-center text-gray-400 text-sm">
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
                <div className="p-4">
                  <h2 className="font-medium text-gray-900">{bike.title}</h2>
                  <p className="text-sm text-gray-500 mt-0.5">📍 {bike.location}</p>
                  <p className="text-sm font-semibold text-teal-700 mt-2">
                    {formatCents(bike.price_per_day_cents)}{" "}
                    <span className="font-normal text-gray-500">/ day</span>
                  </p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
