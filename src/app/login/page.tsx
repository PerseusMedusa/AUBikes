"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login } from "@/app/actions/auth";
import { Input, FieldError } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12 sm:py-16">
      <Card className="w-full max-w-sm p-6 sm:p-8">
        <h1 className="text-2xl font-semibold text-gray-900 mb-6">Log in</h1>
        <form action={action} className="flex flex-col gap-4">
          <Input id="email" name="email" type="email" label="Email" required placeholder="you@school.edu" />
          <Input id="password" name="password" type="password" label="Password" required />
          {state?.error && <FieldError>{state.error}</FieldError>}
          <Button type="submit" disabled={pending} className="w-full mt-2">
            {pending ? "Logging in..." : "Log in"}
          </Button>
        </form>
        <p className="mt-6 text-sm text-gray-500">
          Need an account?{" "}
          <Link href="/signup" className="text-teal-700 font-medium hover:underline">
            Sign up
          </Link>
        </p>
      </Card>
    </div>
  );
}
