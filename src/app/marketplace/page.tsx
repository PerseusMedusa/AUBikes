import Link from "next/link";
import { prisma } from "@/lib/db";
import BikeCard from "@/components/BikeCard";
import Card from "@/components/ui/Card";

export default async function MarketplacePage() {
  const bikes = await prisma.bike.findMany({
    where: { isActive: true, listingType: "SALE", soldAt: null },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-5xl w-full px-4 sm:px-6 py-10 sm:py-12">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">Bikes for sale</h1>
        <p className="text-sm text-gray-500 mt-1">
          {bikes.length} bike{bikes.length === 1 ? "" : "s"} for sale by students &middot;{" "}
          <Link href="/bikes" className="text-teal-700 hover:underline">
            looking to rent instead?
          </Link>
        </p>
      </div>
      {bikes.length === 0 ? (
        <Card className="px-6 py-12 text-center">
          <p className="text-gray-600">
            No bikes for sale yet.{" "}
            <Link href="/bikes/new" className="text-teal-700 font-medium hover:underline">
              Be the first to list one.
            </Link>
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {bikes.map((bike) => (
            <BikeCard key={bike.id} bike={bike} />
          ))}
        </div>
      )}
    </div>
  );
}
