import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth/session";
import { attributeMeta, brandOptions, categoryOptions } from "@/lib/admin/catalog";
import { AdminPage } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";

export const metadata: Metadata = { title: "Новый товар" };

export default async function NewProduct() {
  await requireStaff();
  return (
    <AdminPage title="Новый товар" back={{ href: "/admin/products", label: "Товары" }} description="Сначала сохраните, потом добавьте фото. Новый товар создаётся как черновик.">
      <ProductForm
        brands={await brandOptions()}
        categories={await categoryOptions()}
        attributes={attributeMeta()}
        initial={{ name: "", slug: "", sku: "", brandId: "", categoryId: "", status: "draft", featured: false, isNew: true, price: "", compareAtPrice: "", stringingPrice: "", tagline: null, description: null, optionKey: "", colorName: "", colorHex: "", styleGroup: "", specs: [], variants: [{ optionValue: "", sku: "", price: "", stock: "0" }] }}
      />
    </AdminPage>
  );
}
