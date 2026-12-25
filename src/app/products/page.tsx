import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductsClient } from "@/components/ProductsClient";

export default function ProductsPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader activePath="/products" />

      <section className="border-b border-slate-200 bg-[#f8fafc] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-600">
            Products &amp; Services
          </p>
          <h1 className="mt-2 max-w-2xl text-4xl font-bold tracking-[-0.03em] text-slate-950">
            One platform for teaching, placements, hiring, and proctored exams.
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-600">
            Click <strong>Deploy</strong> or <strong>Contact</strong> on any
            product below — every request goes directly to the{" "}
            <strong>SUDHIR TUTORIALS</strong> Admin Portal for fast onboarding.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <ProductsClient />
      </section>

      <SiteFooter />
    </div>
  );
}
