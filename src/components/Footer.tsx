import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-gray-200 mt-auto">
      <div className="mx-auto max-w-5xl px-4 py-6 text-sm text-gray-500 flex flex-wrap gap-x-6 gap-y-2">
        <span>🚲 Campus Bikes</span>
        <Link href="/policy" className="hover:text-gray-700">
          Condition &amp; damage policy
        </Link>
      </div>
    </footer>
  );
}
