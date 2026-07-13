import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatCents, statusTone } from "@/lib/format";
import { OwnerBookingActions, PayButton, CancelBookingButton } from "@/components/BookingActions";
import MessageThread from "@/components/MessageThread";
import DamageReportSection from "@/components/DamageReportSection";
import Card, { Badge } from "@/components/ui/Card";
import type { Bike, Booking, Message, DamageReport } from "@/lib/supabase/types";

export default async function BookingDetailPage({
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

  const { data: booking } = await supabase
    .from("bookings")
    .select("*, bikes(*)")
    .eq("id", id)
    .single<Booking & { bikes: Bike }>();

  if (!booking) {
    notFound();
  }

  const bike = booking.bikes;
  const isRenter = booking.renter_id === user.id;
  const isOwner = bike.owner_id === user.id;

  if (!isRenter && !isOwner) {
    notFound();
  }

  const [{ data: messages }, { data: damageReports }] = await Promise.all([
    supabase
      .from("messages")
      .select("*")
      .eq("booking_id", id)
      .order("created_at", { ascending: true })
      .returns<Message[]>(),
    supabase
      .from("damage_reports")
      .select("*")
      .eq("booking_id", id)
      .order("created_at", { ascending: false })
      .returns<DamageReport[]>(),
  ]);

  return (
    <div className="mx-auto max-w-2xl w-full px-4 sm:px-6 py-10 sm:py-12 flex flex-col gap-8">
      <div>
        <Link href="/dashboard" className="text-sm text-gray-500 hover:text-gray-700">
          ← Back to dashboard
        </Link>
      </div>

      <Card className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <Link href={`/bikes/${bike.id}`} className="font-medium text-gray-900 hover:underline">
              {bike.title}
            </Link>
            <p className="text-sm text-gray-500 mt-0.5">📍 {bike.location}</p>
            <p className="text-sm text-gray-500 mt-1">
              {booking.start_date} to {booking.end_date} &middot;{" "}
              {formatCents(booking.total_price_cents)}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {isRenter ? "You are renting this bike" : "You own this bike"}
            </p>
            <div className="mt-2">
              <Badge tone={statusTone(booking.status)}>{booking.status}</Badge>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            {isOwner && booking.status === "pending" && (
              <OwnerBookingActions bookingId={booking.id} />
            )}
            {isRenter && booking.status === "accepted" && (
              <PayButton bookingId={booking.id} />
            )}
            {isRenter && (booking.status === "pending" || booking.status === "accepted") && (
              <CancelBookingButton bookingId={booking.id} />
            )}
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="font-medium text-gray-900 mb-4">Messages</h2>
        <MessageThread bookingId={booking.id} messages={messages ?? []} currentUserId={user.id} />
      </Card>

      <DamageReportSection
        bookingId={booking.id}
        reports={damageReports ?? []}
        isOwner={isOwner}
        isRenter={isRenter}
      />
    </div>
  );
}
