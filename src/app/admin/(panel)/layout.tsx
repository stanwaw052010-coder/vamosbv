import { requireStaff } from "@/lib/auth/session";
import { sidebarCounts } from "@/lib/admin/guard";
import { Sidebar } from "@/components/admin/Sidebar";
import { site } from "@/config/site";
import { activeProvider } from "@/lib/payments";
import { blobStoreWithoutToken, ephemeralStorage, ephemeralUploads } from "@/lib/storage";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  return (
    <div className="lg:flex">
      <Sidebar user={{ name: user.name, role: user.role }} counts={await sidebarCounts()} />
      <div className="min-w-0 flex-1">
        {ephemeralStorage ? (
          <div className="bg-clay px-5 py-2 text-center text-xs text-chalk sm:px-8">
            Демо-хостинг: база данных не подключена, поэтому товары, заказы, аккаунты и фото сбрасываются при перезапуске сервера, а настоящая оплата выключена. Чтобы данные сохранялись, подключите базу Turso (TURSO_DATABASE_URL) и Vercel Blob.
          </div>
        ) : (
          ephemeralUploads && (
            <div className="bg-clay px-5 py-2 text-center text-xs text-chalk sm:px-8">
              {blobStoreWithoutToken
                ? "Загруженные фото пока не сохраняются: хранилище Blob подключено без токена. В Vercel → Storage → хранилище Blob → Projects подключите проект заново с галочкой «Add a read-write token env var» (BLOB_READ_WRITE_TOKEN) и сделайте Redeploy."
                : "Загруженные в админке фото на этом хостинге не сохраняются: перед загрузкой фото товаров подключите Vercel Blob (BLOB_READ_WRITE_TOKEN)."}
            </div>
          )
        )}
        {activeProvider() === "manual" ? (
          <div className="bg-optic px-5 py-2 text-center text-xs text-court-950 sm:px-8">
            Онлайн-оплата не подключена: заказы приходят со статусом «Ожидает оплаты», покупатель видит, что магазин свяжется с ним. Когда он заплатит, нажмите в заказе «Отметить оплату».
            {site.demoMode && <> Сайт пока закрыт от поисковиков (демо-режим): при запуске задайте <span className="font-mono">NEXT_PUBLIC_DEMO_MODE=false</span>.</>}
          </div>
        ) : site.demoMode && (
          <div className="bg-optic px-5 py-2 text-center text-xs text-court-950 sm:px-8">
            Включён демо-режим: на сайте видна плашка «демо», оплата тестовая. При запуске магазина задайте <span className="font-mono">NEXT_PUBLIC_DEMO_MODE=false</span>.
          </div>
        )}
        <main>{children}</main>
      </div>
    </div>
  );
}
