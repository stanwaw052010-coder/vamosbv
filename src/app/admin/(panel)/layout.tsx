import { requireStaff } from "@/lib/auth/session";
import { sidebarCounts } from "@/lib/admin/guard";
import { Sidebar } from "@/components/admin/Sidebar";
import { site } from "@/config/site";
import { blobStoreWithoutToken, ephemeralStorage, ephemeralUploads } from "@/lib/storage";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  return (
    <div className="lg:flex">
      <Sidebar user={{ name: user.name, role: user.role }} counts={await sidebarCounts()} />
      <div className="min-w-0 flex-1">
        {ephemeralStorage ? (
          <div className="bg-clay px-5 py-2 text-center text-xs text-chalk sm:px-8">
            Preview hosting: no hosted database is connected, so products, orders, accounts and photos reset when the server instance restarts, and real payments are switched off. Connect a Turso database (TURSO_DATABASE_URL) and Vercel Blob to keep them.
          </div>
        ) : (
          ephemeralUploads && (
            <div className="bg-clay px-5 py-2 text-center text-xs text-chalk sm:px-8">
              {blobStoreWithoutToken
                ? "Photos uploaded in the admin are not kept yet: the Blob store is connected without a read-write token. In Vercel → Storage → the Blob store → Projects, connect the project again with “Add a read-write token env var” ticked (BLOB_READ_WRITE_TOKEN), then redeploy."
                : "Photos uploaded in the admin are not kept on this host: connect Vercel Blob (BLOB_READ_WRITE_TOKEN) before uploading product photos."}
            </div>
          )
        )}
        {site.demoMode && (
          <div className="bg-optic px-5 py-2 text-center text-xs text-court-950 sm:px-8">
            Demo mode is on: the storefront shows a demo banner and payments run in test mode. Set <span className="font-mono">NEXT_PUBLIC_DEMO_MODE=false</span> when going live.
          </div>
        )}
        <main>{children}</main>
      </div>
    </div>
  );
}
