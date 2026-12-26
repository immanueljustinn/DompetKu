import type { Metadata } from "next";
import { CategoriesView } from "@/components/categories/categories-view";

export const metadata: Metadata = {
  title: "Kategori",
  description:
    "Atur kategori bawaan dan kustom untuk mengelompokkan pemasukan serta pengeluaran.",
};

export default function CategoriesPage() {
  return <CategoriesView />;
}
