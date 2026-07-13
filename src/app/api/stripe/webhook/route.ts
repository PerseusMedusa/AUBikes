import { NextResponse, type NextRequest } from "next/server";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe/server";
import { prisma } from "@/lib/db";

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature!,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch (err) {
    return NextResponse.json(
      { error: `Webhook signature verification failed: ${(err as Error).message}` },
      { status: 400 },
    );
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const type = session.metadata?.type;

    if (type === "purchase" && session.metadata?.purchaseId) {
      const purchase = await prisma.purchase.findUnique({
        where: { id: session.metadata.purchaseId },
      });
      if (purchase) {
        await prisma.$transaction([
          prisma.purchase.update({ where: { id: purchase.id }, data: { status: "paid" } }),
          prisma.bike.update({
            where: { id: purchase.bikeId },
            data: { soldAt: new Date(), isActive: false },
          }),
        ]);
      }
    } else if (session.metadata?.bookingId) {
      await prisma.booking.update({
        where: { id: session.metadata.bookingId },
        data: { status: "paid" },
      });
    }
  }

  return NextResponse.json({ received: true });
}
