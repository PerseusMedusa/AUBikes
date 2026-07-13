-- CreateEnum
CREATE TYPE "ListingType" AS ENUM ('RENT', 'SALE');

-- CreateEnum
CREATE TYPE "PurchaseStatus" AS ENUM ('requested', 'accepted', 'declined', 'paid', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('online', 'in_person');

-- AlterTable
ALTER TABLE "Bike" ADD COLUMN     "listingType" "ListingType" NOT NULL DEFAULT 'RENT',
ADD COLUMN     "salePriceCents" INTEGER,
ADD COLUMN     "soldAt" TIMESTAMP(3),
ALTER COLUMN "pricePerDayCents" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Booking" DROP COLUMN "during";

-- CreateTable
CREATE TABLE "Purchase" (
    "id" TEXT NOT NULL,
    "bikeId" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "status" "PurchaseStatus" NOT NULL DEFAULT 'requested',
    "paymentMethod" "PaymentMethod" NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "stripeCheckoutSessionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Purchase_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Purchase_bikeId_idx" ON "Purchase"("bikeId");

-- CreateIndex
CREATE INDEX "Purchase_buyerId_idx" ON "Purchase"("buyerId");

-- CreateIndex
CREATE INDEX "Bike_listingType_idx" ON "Bike"("listingType");

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_bikeId_fkey" FOREIGN KEY ("bikeId") REFERENCES "Bike"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
