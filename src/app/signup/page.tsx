"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signup } from "@/app/actions/auth";
import { Input, FieldError } from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

export default function SignupPage() {
  const [state, action, pending] = useActionState(signup, undefined);

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12 sm:py-16">
      <Card className="w-full max-w-sm p-6 sm:p-8">
        <h1 className="text-2xl font-semibold text-gray-900 mb-6">Create an account</h1>
        <form action={action} className="flex flex-col gap-4">
          <Input id="fullName" name="fullName" label="Full name" placeholder="Jamie Rivera" />
          <Input id="email" name="email" type="email" label="Email" required placeholder="you@school.edu" />
          <Input id="password" name="password" type="password" label="Password" required minLength={6} />
          {state?.error && <FieldError>{state.error}</FieldError>}
          <Button type="submit" disabled={pending} className="w-full mt-2">
            {pending ? "Creating account..." : "Sign up"}
          </Button>
        </form>
        <p className="mt-6 text-sm text-gray-500">
          Already have an account?{" "}
          <Link href="/login" className="text-teal-700 font-medium hover:underline">
            Log in
          </Link>
        </p>
      </Card>
    </div>
  );
}
