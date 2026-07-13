import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatCents } from "@/lib/format";
import BookingForm from "@/components/BookingForm";
import PurchaseForm from "@/components/PurchaseForm";
import Card, { Badge } from "@/components/ui/Card";

export default async function BikeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bike = await prisma.bike.findUnique({ where: { id } });

  if (!bike) {
    notFound();
  }

  const isSale = bike.listingType === "SALE";
  const session = await auth();
  const backHref = isSale ? "/marketplace" : "/bikes";

  return (
    <div className="mx-auto max-w-3xl w-full px-4 sm:px-6 py-10 sm:py-12">
      <Link href={backHref} className="text-sm text-gray-500 hover:text-gray-700">
        ← Back to {isSale ? "marketplace" : "browse"}
      </Link>

      <div className="aspect-video bg-gray-100 rounded-xl overflow-hidden flex items-center justify-center text-gray-400 mt-4 mb-6">
        {bike.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={bike.photoUrl}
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
          {bike.soldAt && (
            <div className="mt-2">
              <Badge tone="gray">Sold</Badge>
            </div>
          )}
        </div>
        <p className="text-xl font-semibold text-teal-700 whitespace-nowrap">
          {isSale ? (
            formatCents(bike.salePriceCents ?? 0)
          ) : (
            <>
              {formatCents(bike.pricePerDayCents ?? 0)}{" "}
              <span className="text-sm font-normal text-gray-500">/ day</span>
            </>
          )}
        </p>
      </div>

      {bike.description && (
        <p className="mt-4 text-gray-700 leading-relaxed">{bike.description}</p>
      )}

      <div className="mt-8">
        {!session?.user ? (
          <Card className="px-5 py-4 text-sm text-gray-600">
            <Link href="/login" className="text-teal-700 font-medium hover:underline">
              Log in
            </Link>{" "}
            to {isSale ? "buy" : "request"} this bike.
          </Card>
        ) : session.user.id === bike.ownerId ? (
          <Card className="px-5 py-4 text-sm text-gray-600 flex items-center justify-between">
            This is your own listing.
            <Link href={`/bikes/${bike.id}/edit`} className="text-teal-700 font-medium hover:underline">
              Edit
            </Link>
          </Card>
        ) : bike.soldAt ? (
          <Card className="px-5 py-4 text-sm text-gray-600">This bike has already been sold.</Card>
        ) : isSale ? (
          <PurchaseForm bikeId={bike.id} />
        ) : (
          <BookingForm bikeId={bike.id} />
        )}
      </div>
    </div>
  );
}
