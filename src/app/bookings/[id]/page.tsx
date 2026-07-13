import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BookingStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatCents, statusTone } from "@/lib/format";
import { OwnerBookingActions, PayButton, CancelBookingButton } from "@/components/BookingActions";
import MessageThread from "@/components/MessageThread";
import DamageReportSection from "@/components/DamageReportSection";
import Card, { Badge } from "@/components/ui/Card";

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const booking = await prisma.booking.findUnique({
    where: { id },
    include: { bike: true },
  });

  if (!booking) {
    notFound();
  }

  const bike = booking.bike;
  const isRenter = booking.renterId === session.user.id;
  const isOwner = bike.ownerId === session.user.id;

  if (!isRenter && !isOwner) {
    notFound();
  }

  const [messages, damageReports] = await Promise.all([
    prisma.message.findMany({ where: { bookingId: id }, orderBy: { createdAt: "asc" } }),
    prisma.damageReport.findMany({ where: { bookingId: id }, orderBy: { createdAt: "desc" } }),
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
              {booking.startDate.toISOString().slice(0, 10)} to{" "}
              {booking.endDate.toISOString().slice(0, 10)} &middot;{" "}
              {formatCents(booking.totalPriceCents)}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {isRenter ? "You are renting this bike" : "You own this bike"}
            </p>
            <div className="mt-2">
              <Badge tone={statusTone(booking.status)}>{booking.status}</Badge>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            {isOwner && booking.status === BookingStatus.pending && (
              <OwnerBookingActions bookingId={booking.id} />
            )}
            {isRenter && booking.status === BookingStatus.accepted && (
              <PayButton bookingId={booking.id} />
            )}
            {isRenter &&
              (booking.status === BookingStatus.pending ||
                booking.status === BookingStatus.accepted) && (
                <CancelBookingButton bookingId={booking.id} />
              )}
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="font-medium text-gray-900 mb-4">Messages</h2>
        <MessageThread bookingId={booking.id} messages={messages} currentUserId={session.user.id} />
      </Card>

      <DamageReportSection
        bookingId={booking.id}
        reports={damageReports}
        isOwner={isOwner}
        isRenter={isRenter}
      />
    </div>
  );
}
