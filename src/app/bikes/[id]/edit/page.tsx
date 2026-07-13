import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import EditBikeForm from "@/components/EditBikeForm";

export default async function EditBikePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const bike = await prisma.bike.findUnique({ where: { id } });

  if (!bike) {
    notFound();
  }

  if (bike.ownerId !== session.user.id) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto max-w-lg w-full px-4 sm:px-6 py-10 sm:py-16">
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">Edit listing</h1>
      <EditBikeForm bike={bike} />
    </div>
  );
}
