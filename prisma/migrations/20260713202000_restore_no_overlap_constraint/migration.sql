-- The marketplace migration accidentally dropped the "during" generated column
-- and its exclusion constraint (a prior migration edit removed only the warning
-- comment, not the destructive DROP COLUMN statement). Restore both.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Booking"
  ADD COLUMN "during" daterange GENERATED ALWAYS AS (daterange("startDate", "endDate", '[]')) STORED;

ALTER TABLE "Booking"
  ADD CONSTRAINT "bookings_no_overlap"
  EXCLUDE USING gist (
    "bikeId" WITH =,
    "during" WITH &&
  ) WHERE (status IN ('accepted'::"BookingStatus", 'paid'::"BookingStatus"));
