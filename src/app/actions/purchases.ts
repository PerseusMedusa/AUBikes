"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { PaymentMethod, PurchaseStatus, ListingType } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { stripe } from "@/lib/stripe/server";

export type PurchaseFormState = { error?: string } | undefined;

export async function requestPurchase(_prevState: PurchaseFormState, formData: FormData) {
  const session = await auth();
  if (!session?.user) {
    return { error: "You must be logged in to buy a bike." };
  }

  const bikeId = String(formData.get("bikeId") ?? "");
  const paymentMethod =
    String(formData.get("paymentMethod") ?? "") === "online"
      ? PaymentMethod.online
      : PaymentMethod.in_person;

  const bike = await prisma.bike.findUnique({ where: { id: bikeId } });
  if (!bike || bike.listingType !== ListingType.SALE) {
    return { error: "Listing not found." };
  }

  if (bike.soldAt) {
    return { error: "This bike has already been sold." };
  }

  if (bike.ownerId === session.user.id) {
    return { error: "You can't buy your own bike." };
  }

  await prisma.purchase.create({
    data: {
      bikeId,
      buyerId: session.user.id,
      paymentMethod,
      priceCents: bike.salePriceCents ?? 0,
    },
  });

  revalidatePath(`/bikes/${bikeId}`);
  redirect("/dashboard");
}

export async function respondToPurchase(purchaseId: string, status: PurchaseStatus) {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const purchase = await prisma.purchase.findUnique({
    where: { id: purchaseId },
    include: { bike: true },
  });

  if (!purchase) {
    throw new Error("Purchase request not found");
  }

  if (purchase.bike.ownerId !== session.user.id) {
    throw new Error("Only the bike owner can respond to this request");
  }

  if (status === PurchaseStatus.accepted && purchase.bike.soldAt) {
    throw new Error("This bike has already been sold.");
  }

  await prisma.purchase.update({ where: { id: purchaseId }, data: { status } });

  if (status === PurchaseStatus.accepted) {
    // Other pending requests on this bike are moot once one buyer is accepted.
    await prisma.purchase.updateMany({
      where: {
        bikeId: purchase.bikeId,
        status: PurchaseStatus.requested,
        id: { not: purchaseId },
      },
      data: { status: PurchaseStatus.declined },
    });
  }

  revalidatePath("/dashboard");
}

export async function cancelPurchase(purchaseId: string) {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const purchase = await prisma.purchase.findUnique({ where: { id: purchaseId } });
  if (!purchase) {
    throw new Error("Purchase request not found");
  }

  if (purchase.buyerId !== session.user.id) {
    throw new Error("Only the buyer can cancel this request");
  }

  if (purchase.status !== PurchaseStatus.requested && purchase.status !== PurchaseStatus.accepted) {
    throw new Error("This purchase can no longer be cancelled.");
  }

  await prisma.purchase.update({
    where: { id: purchaseId },
    data: { status: PurchaseStatus.cancelled },
  });

  revalidatePath("/dashboard");
}

export async function markPurchaseCompleted(purchaseId: string) {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const purchase = await prisma.purchase.findUnique({
    where: { id: purchaseId },
    include: { bike: true },
  });

  if (!purchase) {
    throw new Error("Purchase request not found");
  }

  if (purchase.buyerId !== session.user.id && purchase.bike.ownerId !== session.user.id) {
    throw new Error("You're not part of this purchase.");
  }

  if (purchase.paymentMethod !== PaymentMethod.in_person) {
    throw new Error("Online purchases complete automatically once paid.");
  }

  if (purchase.status !== PurchaseStatus.accepted) {
    throw new Error("This purchase hasn't been accepted yet.");
  }

  await prisma.$transaction([
    prisma.purchase.update({
      where: { id: purchaseId },
      data: { status: PurchaseStatus.completed },
    }),
    prisma.bike.update({
      where: { id: purchase.bikeId },
      data: { soldAt: new Date(), isActive: false },
    }),
  ]);

  revalidatePath("/dashboard");
  revalidatePath("/marketplace");
}

export async function payForPurchase(purchaseId: string) {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const purchase = await prisma.purchase.findUnique({
    where: { id: purchaseId },
    include: { bike: true },
  });

  if (!purchase) {
    throw new Error("Purchase request not found");
  }

  if (purchase.buyerId !== session.user.id) {
    throw new Error("Only the buyer can pay for this purchase");
  }

  if (purchase.status !== PurchaseStatus.accepted) {
    throw new Error("This purchase has not been accepted yet");
  }

  if (purchase.paymentMethod !== PaymentMethod.online) {
    throw new Error("This purchase is set up for in-person payment.");
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const checkoutSession = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "usd",
          unit_amount: purchase.priceCents,
          product_data: { name: `Purchase: ${purchase.bike.title}` },
        },
        quantity: 1,
      },
    ],
    success_url: `${siteUrl}/dashboard?paid=1`,
    cancel_url: `${siteUrl}/dashboard`,
    metadata: { type: "purchase", purchaseId },
  });

  await prisma.purchase.update({
    where: { id: purchaseId },
    data: { stripeCheckoutSessionId: checkoutSession.id },
  });

  return { url: checkoutSession.url! };
}
