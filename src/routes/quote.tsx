import { ClientOnly, createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getCrmCatalog } from "@/lib/crm-catalog.functions";
import { CRM_REFRESH_MS, crmCatalogSchema } from "@/lib/crm-catalog";
import { CrmQuoteFlow } from "@/components/crm-quote-flow";
import { Button } from "@/components/ui/button";

const catalogQuery = queryOptions({ queryKey: ["crm", "bot-catalog"], queryFn: async () => crmCatalogSchema.parse(JSON.parse(await getCrmCatalog())), staleTime: 0, refetchInterval: CRM_REFRESH_MS, refetchOnWindowFocus: "always", refetchOnReconnect: "always", retry: 1 });
export const Route = createFileRoute("/quote")({
  head: () => ({ meta: [
    { title: "أكتس — عرض سعر مباشر من ACTES CRM" },
    { name: "description", content: "حاسبة عروض أسعار أكتس السكنية والتجارية والصحية بأصناف وأسعار ACTES CRM المحدثة وتصدير PDF." },
    { property: "og:title", content: "أكتس — عرض سعر مباشر من ACTES CRM" },
    { property: "og:description", content: "إعداد عرض سعر منظومتك بأصناف وأسعار أكتس المعتمدة." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  pendingComponent: () => <main dir="rtl" className="grid min-h-dvh place-items-center bg-background text-foreground"><p role="status">جارٍ جلب أصناف وأسعار أكتس…</p></main>,
  errorComponent: QuoteError,
  component: QuotePage,
});
function QuoteError() {
  const router = useRouter();
  return <main dir="rtl" className="grid min-h-dvh place-content-center gap-5 bg-background p-6 text-center text-foreground"><h1 className="text-xl font-bold">تعذر الاتصال بنظام ACTES CRM</h1><p>لا يمكن إصدار عرض سعر دون الأصناف والأسعار المحدثة.</p><Button onClick={() => void router.invalidate()}>إعادة المحاولة</Button><Button variant="outline" asChild><Link to="/">الرئيسية</Link></Button></main>;
}
function QuotePage() {
  const query = useSuspenseQuery(catalogQuery);
  return <ClientOnly fallback={<main dir="rtl" className="grid min-h-dvh place-items-center bg-background text-foreground"><p role="status">جارٍ تجهيز عرض السعر…</p></main>}><CrmQuoteFlow catalog={query.data} refreshing={query.isFetching} syncError={query.isRefetchError} refresh={async () => { const fresh = await query.refetch({ throwOnError: true }); if (!fresh.data) throw new Error("تعذر تحديث الأسعار."); return fresh.data; }} /></ClientOnly>;
}