import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth/session";
import { attributeMeta, brandOptions, categoryOptions } from "@/lib/admin/catalog";
import { AdminPage } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";

export const metadata: Metadata = { title: "New product" };

export default async function NewProduct() {
  await requireStaff();
  return (
    <AdminPage title="New product" back={{ href: "/admin/products", label: "Products" }} description="Save first, then add images. New products start as drafts.">
      <ProductForm
        brands={await brandOptions()}
        categories={await categoryOptions()}
        attributes={attributeMeta()}
        initial={{ name: "", slug: "", sku: "", brandId: "", categoryId: "", status: "draft", featured: false, isNew: true, price: "", compareAtPrice: "", stringingPrice: "", tagline: null, description: null, optionKey: "", colorName: "", colorHex: "", styleGroup: "", specs: [], variants: [{ optionValue: "", sku: "", price: "", stock: "0" }] }}
      />
    </AdminPage>
  );
}
