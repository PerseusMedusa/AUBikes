import Link from "next/link";
import { auth } from "@/lib/auth";
import { logout } from "@/app/actions/auth";

export default async function Nav() {
  const session = await auth();
  const user = session?.user;

  const linkClasses = "text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors";

  return (
    <nav className="sticky top-0 z-10 border-b border-gray-200 bg-white/80 backdrop-blur-sm">
      <div className="mx-auto max-w-5xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <Link href="/" className="flex items-center gap-1.5 font-semibold text-gray-900">
          <span className="text-lg">🚲</span>
          AUBikes
        </Link>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/bikes" className={linkClasses}>
            Rent
          </Link>
          <Link href="/marketplace" className={linkClasses}>
            Buy
          </Link>
          {user ? (
            <>
              <Link href="/bikes/new" className={linkClasses}>
                List a bike
              </Link>
              <Link href="/dashboard" className={linkClasses}>
                Dashboard
              </Link>
              <form action={logout}>
                <button type="submit" className={linkClasses}>
                  Log out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={linkClasses}>
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-lg bg-teal-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-teal-700 transition-colors"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
