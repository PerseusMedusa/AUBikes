import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PurchaseStatus, PaymentMethod } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatCents, statusTone } from "@/lib/format";
import {
  OwnerPurchaseActions,
  PurchasePayButton,
  CancelPurchaseButton,
  MarkCompletedButton,
} from "@/components/PurchaseActions";
import Card, { Badge } from "@/components/ui/Card";

export default async function PurchaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const purchase = await prisma.purchase.findUnique({
    where: { id },
    include: { bike: true },
  });

  if (!purchase) {
    notFound();
  }

  const bike = purchase.bike;
  const isBuyer = purchase.buyerId === session.user.id;
  const isOwner = bike.ownerId === session.user.id;

  if (!isBuyer && !isOwner) {
    notFound();
  }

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
              {formatCents(purchase.priceCents)} &middot;{" "}
              {purchase.paymentMethod === PaymentMethod.online ? "Pay online" : "Pay in person"}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {isBuyer ? "You are buying this bike" : "You own this bike"}
            </p>
            <div className="mt-2">
              <Badge tone={statusTone(purchase.status)}>{purchase.status}</Badge>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            {isOwner && purchase.status === PurchaseStatus.requested && (
              <OwnerPurchaseActions purchaseId={purchase.id} />
            )}
            {isBuyer &&
              purchase.status === PurchaseStatus.accepted &&
              purchase.paymentMethod === PaymentMethod.online && (
                <PurchasePayButton purchaseId={purchase.id} />
              )}
            {(isBuyer || isOwner) &&
              purchase.status === PurchaseStatus.accepted &&
              purchase.paymentMethod === PaymentMethod.in_person && (
                <MarkCompletedButton purchaseId={purchase.id} />
              )}
            {isBuyer &&
              (purchase.status === PurchaseStatus.requested ||
                purchase.status === PurchaseStatus.accepted) && (
                <CancelPurchaseButton purchaseId={purchase.id} />
              )}
          </div>
        </div>
      </Card>
    </div>
  );
}
