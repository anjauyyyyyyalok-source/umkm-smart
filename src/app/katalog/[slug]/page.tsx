import { notFound } from "next/navigation";
import { MessageCircle, Store } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { buildWhatsAppUrl, formatRupiah } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PublicCatalogPage({
  params,
}: {
  params: { slug: string };
}) {
  const business = await prisma.business.findUnique({
    where: { slug: params.slug },
    include: { setting: true },
  });

  if (!business || !business.isActive || business.setting?.catalogEnabled === false) {
    notFound();
  }

  const products = await prisma.product.findMany({
    where: {
      businessId: business.id,
      deletedAt: null,
      isActive: true,
      isCatalogVisible: true,
    },
    include: { category: { select: { name: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="border-b border-slate-200 bg-white px-4 py-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white">
            <Store className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {business.name}
            </h1>
            <p className="text-xs text-slate-500">
              {business.city ? `${business.city} · ` : ""}
              {business.description || "Katalog Produk Resmi"}
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {products.length === 0 ? (
          <div className="card p-12 text-center text-sm text-slate-500">
            Belum ada produk yang ditampilkan di katalog ini.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <div key={p.id} className="card flex flex-col justify-between overflow-hidden">
                {p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imageUrl} alt={p.name} className="h-44 w-full object-cover" />
                ) : (
                  <div className="flex h-44 items-center justify-center bg-slate-100 text-xs text-slate-400 dark:bg-slate-800">
                    {p.category?.name || "Produk"}
                  </div>
                )}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="text-[11px] font-medium text-brand-600">
                      {p.category?.name || "Umum"}
                    </p>
                    <h2 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                      {p.name}
                    </h2>
                    {p.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                        {p.description}
                      </p>
                    )}
                  </div>
                  <div className="mt-4">
                    <p className="text-base font-bold text-slate-900 dark:text-white">
                      {formatRupiah(Number(p.sellPrice))}
                      <span className="text-xs font-normal text-slate-400"> / {p.unit}</span>
                    </p>
                    {business.whatsapp && (
                      <a
                        href={buildWhatsAppUrl(
                          business.whatsapp,
                          `Halo ${business.name}, saya tertarik memesan produk: ${p.name} (${formatRupiah(Number(p.sellPrice))}). Apakah masih tersedia?`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-primary mt-3 w-full py-2 text-xs"
                      >
                        <MessageCircle className="h-4 w-4" /> Pesan via WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
