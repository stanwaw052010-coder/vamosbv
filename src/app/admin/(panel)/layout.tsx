import { requireStaff } from "@/lib/auth/session";
import { sidebarCounts } from "@/lib/admin/guard";
import { Sidebar } from "@/components/admin/Sidebar";
import { site } from "@/config/site";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  return (
    <div className="lg:flex">
      <Sidebar user={{ name: user.name, role: user.role }} counts={sidebarCounts()} />
      <div className="min-w-0 flex-1">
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
