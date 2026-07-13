import { DAMAGE_PRESETS } from "@/lib/damagePricing";
import Card from "@/components/ui/Card";

export default function PolicyPage() {
  return (
    <div className="mx-auto max-w-2xl w-full px-4 sm:px-6 py-10 sm:py-12 flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Condition &amp; damage policy</h1>
        <p className="text-gray-600 mt-2">
          Campus Bikes doesn&apos;t charge for damage automatically — renters and owners settle
          up directly. This page exists so both sides have a fair, shared reference instead of
          guessing.
        </p>
      </div>

      <Card className="p-5">
        <h2 className="font-medium text-gray-900 mb-3">How condition is judged</h2>
        <p className="text-sm text-gray-700 leading-relaxed">
          The bike&apos;s listing photo is the reference for its condition before the rental.
          If something changes, the owner can file a damage report on the booking page with a
          description, an optional photo, and an estimated cost. Renters can dispute a report
          they disagree with — disputes don&apos;t auto-resolve, they just flag that the two of
          you need to talk it through.
        </p>
      </Card>

      <Card className="p-5">
        <h2 className="font-medium text-gray-900 mb-3">Suggested repair costs</h2>
        <p className="text-sm text-gray-600 mb-4">
          These are starting points, not fixed prices — actual cost depends on the bike and the
          damage. Use them as a fairness check, not a bill.
        </p>
        <ul className="divide-y divide-gray-100">
          {DAMAGE_PRESETS.filter((p) => p.costDollars != null).map((preset) => (
            <li key={preset.label} className="flex items-center justify-between py-2.5 text-sm">
              <span className="text-gray-700">{preset.label}</span>
              <span className="font-medium text-gray-900">${preset.costDollars}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="p-5">
        <h2 className="font-medium text-gray-900 mb-3">General guidance</h2>
        <ul className="list-disc list-inside text-sm text-gray-700 space-y-1.5">
          <li>Normal wear (worn tires, loose chain from regular use) isn&apos;t damage.</li>
          <li>Be reasonable — a $20 tire shouldn&apos;t turn into a $200 claim.</li>
          <li>Document with a photo whenever possible; it makes disputes faster to resolve.</li>
          <li>If you can&apos;t agree, that&apos;s okay — settle it between yourselves like you would with a friend&apos;s bike.</li>
        </ul>
      </Card>
    </div>
  );
}
