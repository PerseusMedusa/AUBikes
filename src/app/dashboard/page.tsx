import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatCents, statusTone } from "@/lib/format";
import { OwnerBookingActions, PayButton } from "@/components/BookingActions";
import BikeListingActions from "@/components/BikeListingActions";
import Card, { Badge } from "@/components/ui/Card";
import type { Bike, Booking } from "@/lib/supabase/types";

type BookingWithBike = Booking & { bikes: Bike };

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: myBikes }, { data: myBookings }, { data: incomingRequests }] =
    await Promise.all([
      supabase
        .from("bikes")
        .select("*")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false })
        .returns<Bike[]>(),
      supabase
        .from("bookings")
        .select("*, bikes(*)")
        .eq("renter_id", user.id)
        .order("created_at", { ascending: false })
        .returns<BookingWithBike[]>(),
      supabase
        .from("bookings")
        .select("*, bikes!inner(*)")
        .eq("bikes.owner_id", user.id)
        .order("created_at", { ascending: false })
        .returns<BookingWithBike[]>(),
    ]);

  return (
    <div className="mx-auto max-w-3xl w-full px-4 sm:px-6 py-10 sm:py-12 flex flex-col gap-10 sm:gap-12">
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">My listings</h2>
          <Link href="/bikes/new" className="text-sm font-medium text-teal-700 hover:underline">
            + List a bike
          </Link>
        </div>
        {!myBikes || myBikes.length === 0 ? (
          <Card className="px-5 py-8 text-center text-sm text-gray-500">
            You haven&apos;t listed any bikes yet.
          </Card>
        ) : (
          <div className="flex flex-col gap-2.5">
            {myBikes.map((bike) => (
              <Card key={bike.id} className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="font-medium text-gray-900">{bike.title}</span>
                  <span className="text-sm text-gray-500 ml-2">
                    {formatCents(bike.price_per_day_cents)} / day
                  </span>
                  {!bike.is_active && (
                    <div className="mt-1">
                      <Badge tone="gray">inactive</Badge>
                    </div>
                  )}
                </div>
                <BikeListingActions bikeId={bike.id} isActive={bike.is_active} />
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Booking requests on my bikes
        </h2>
        {!incomingRequests || incomingRequests.length === 0 ? (
          <Card className="px-5 py-8 text-center text-sm text-gray-500">
            No booking requests yet.
          </Card>
        ) : (
          <div className="flex flex-col gap-2.5">
            {incomingRequests.map((booking) => (
              <Card key={booking.id} className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <Link
                      href={`/bookings/${booking.id}`}
                      className="font-medium text-gray-900 hover:underline"
                    >
                      {booking.bikes.title}
                    </Link>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {booking.start_date} to {booking.end_date} &middot;{" "}
                      {formatCents(booking.total_price_cents)}
                    </p>
                    <div className="mt-2">
                      <Badge tone={statusTone(booking.status)}>{booking.status}</Badge>
                    </div>
                  </div>
                  {booking.status === "pending" && (
                    <OwnerBookingActions bookingId={booking.id} />
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">My bookings</h2>
        {!myBookings || myBookings.length === 0 ? (
          <Card className="px-5 py-8 text-center text-sm text-gray-500">
            You haven&apos;t requested any bikes yet.
          </Card>
        ) : (
          <div className="flex flex-col gap-2.5">
            {myBookings.map((booking) => (
              <Card key={booking.id} className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <Link
                      href={`/bookings/${booking.id}`}
                      className="font-medium text-gray-900 hover:underline"
                    >
                      {booking.bikes.title}
                    </Link>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {booking.start_date} to {booking.end_date} &middot;{" "}
                      {formatCents(booking.total_price_cents)}
                    </p>
                    <div className="mt-2">
                      <Badge tone={statusTone(booking.status)}>{booking.status}</Badge>
                    </div>
                  </div>
                  {booking.status === "accepted" && <PayButton bookingId={booking.id} />}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
