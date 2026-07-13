import Link from "next/link";
import { redirect } from "next/navigation";
import { BookingStatus, PurchaseStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatCents, statusTone } from "@/lib/format";
import { OwnerBookingActions, PayButton } from "@/components/BookingActions";
import { OwnerPurchaseActions, PurchasePayButton } from "@/components/PurchaseActions";
import BikeListingActions from "@/components/BikeListingActions";
import Card, { Badge } from "@/components/ui/Card";

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const userId = session.user.id;

  const [myBikes, myBookings, incomingRequests, myPurchases, incomingPurchaseRequests] =
    await Promise.all([
      prisma.bike.findMany({ where: { ownerId: userId }, orderBy: { createdAt: "desc" } }),
      prisma.booking.findMany({
        where: { renterId: userId },
        include: { bike: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.booking.findMany({
        where: { bike: { ownerId: userId } },
        include: { bike: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.purchase.findMany({
        where: { buyerId: userId },
        include: { bike: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.purchase.findMany({
        where: { bike: { ownerId: userId } },
        include: { bike: true },
        orderBy: { createdAt: "desc" },
      }),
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
        {myBikes.length === 0 ? (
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
                    {bike.listingType === "SALE"
                      ? formatCents(bike.salePriceCents ?? 0)
                      : `${formatCents(bike.pricePerDayCents ?? 0)} / day`}
                  </span>
                  {bike.soldAt && (
                    <div className="mt-1">
                      <Badge tone="gray">sold</Badge>
                    </div>
                  )}
                  {!bike.isActive && !bike.soldAt && (
                    <div className="mt-1">
                      <Badge tone="gray">inactive</Badge>
                    </div>
                  )}
                </div>
                <BikeListingActions bikeId={bike.id} isActive={bike.isActive} />
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Booking requests on my bikes
        </h2>
        {incomingRequests.length === 0 ? (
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
                      {booking.bike.title}
                    </Link>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {booking.startDate.toISOString().slice(0, 10)} to{" "}
                      {booking.endDate.toISOString().slice(0, 10)} &middot;{" "}
                      {formatCents(booking.totalPriceCents)}
                    </p>
                    <div className="mt-2">
                      <Badge tone={statusTone(booking.status)}>{booking.status}</Badge>
                    </div>
                  </div>
                  {booking.status === BookingStatus.pending && (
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
        {myBookings.length === 0 ? (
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
                      {booking.bike.title}
                    </Link>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {booking.startDate.toISOString().slice(0, 10)} to{" "}
                      {booking.endDate.toISOString().slice(0, 10)} &middot;{" "}
                      {formatCents(booking.totalPriceCents)}
                    </p>
                    <div className="mt-2">
                      <Badge tone={statusTone(booking.status)}>{booking.status}</Badge>
                    </div>
                  </div>
                  {booking.status === BookingStatus.accepted && (
                    <PayButton bookingId={booking.id} />
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Purchase requests on my bikes for sale
        </h2>
        {incomingPurchaseRequests.length === 0 ? (
          <Card className="px-5 py-8 text-center text-sm text-gray-500">
            No purchase requests yet.
          </Card>
        ) : (
          <div className="flex flex-col gap-2.5">
            {incomingPurchaseRequests.map((purchase) => (
              <Card key={purchase.id} className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <Link
                      href={`/purchases/${purchase.id}`}
                      className="font-medium text-gray-900 hover:underline"
                    >
                      {purchase.bike.title}
                    </Link>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {formatCents(purchase.priceCents)} &middot;{" "}
                      {purchase.paymentMethod === "online" ? "Pay online" : "Pay in person"}
                    </p>
                    <div className="mt-2">
                      <Badge tone={statusTone(purchase.status)}>{purchase.status}</Badge>
                    </div>
                  </div>
                  {purchase.status === PurchaseStatus.requested && (
                    <OwnerPurchaseActions purchaseId={purchase.id} />
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">My purchases</h2>
        {myPurchases.length === 0 ? (
          <Card className="px-5 py-8 text-center text-sm text-gray-500">
            You haven&apos;t requested to buy any bikes yet.
          </Card>
        ) : (
          <div className="flex flex-col gap-2.5">
            {myPurchases.map((purchase) => (
              <Card key={purchase.id} className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <Link
                      href={`/purchases/${purchase.id}`}
                      className="font-medium text-gray-900 hover:underline"
                    >
                      {purchase.bike.title}
                    </Link>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {formatCents(purchase.priceCents)} &middot;{" "}
                      {purchase.paymentMethod === "online" ? "Pay online" : "Pay in person"}
                    </p>
                    <div className="mt-2">
                      <Badge tone={statusTone(purchase.status)}>{purchase.status}</Badge>
                    </div>
                  </div>
                  {purchase.status === PurchaseStatus.accepted &&
                    purchase.paymentMethod === "online" && (
                      <PurchasePayButton purchaseId={purchase.id} />
                    )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
