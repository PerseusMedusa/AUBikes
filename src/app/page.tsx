import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 sm:px-6 py-16 sm:py-24 text-center bg-gradient-to-b from-teal-50/60 to-white">
      <span className="text-4xl">🚲</span>
      <h1 className="max-w-xl text-3xl sm:text-4xl font-semibold tracking-tight text-gray-900">
        Rent or buy a bike from another student. List yours when you&apos;re not using it.
      </h1>
      <p className="max-w-md text-base sm:text-lg text-gray-600">
        AUBikes connects students who need a ride with students who have a
        spare bike sitting around — rent it by the day, or buy it outright.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs sm:max-w-none sm:w-auto">
        <Link
          href="/bikes"
          className="rounded-lg bg-teal-600 px-6 py-3 text-white font-medium hover:bg-teal-700 transition-colors"
        >
          Browse rentals
        </Link>
        <Link
          href="/marketplace"
          className="rounded-lg border border-gray-300 bg-white px-6 py-3 font-medium text-gray-900 hover:bg-gray-50 transition-colors"
        >
          Browse for sale
        </Link>
      </div>
    </div>
  );
}
