import Link from "next/link";
import { formatCents } from "@/lib/format";
import Card from "@/components/ui/Card";
import type { Bike } from "@prisma/client";

export default function BikeCard({ bike }: { bike: Bike }) {
  const isSale = bike.listingType === "SALE";

  return (
    <Link href={`/bikes/${bike.id}`}>
      <Card className="overflow-hidden h-full hover:shadow-md hover:border-gray-300 transition-all">
        <div className="aspect-video bg-gray-100 flex items-center justify-center text-gray-400 text-sm">
          {bike.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={bike.photoUrl} alt={bike.title} className="w-full h-full object-cover" />
          ) : (
            "No photo"
          )}
        </div>
        <div className="p-4">
          <h2 className="font-medium text-gray-900">{bike.title}</h2>
          <p className="text-sm text-gray-500 mt-0.5">📍 {bike.location}</p>
          <p className="text-sm font-semibold text-teal-700 mt-2">
            {isSale ? (
              formatCents(bike.salePriceCents ?? 0)
            ) : (
              <>
                {formatCents(bike.pricePerDayCents ?? 0)}{" "}
                <span className="font-normal text-gray-500">/ day</span>
              </>
            )}
          </p>
        </div>
      </Card>
    </Link>
  );
}
