import type { Metadata } from "next";
import { CategoriesView } from "@/components/categories/categories-view";

export const metadata: Metadata = {
  title: "Kategori — DompetKu",
  description:
    "Atur kategori bawaan dan custom untuk mengelompokkan pemasukan serta pengeluaran.",
};

export default function CategoriesPage() {
  return <CategoriesView />;
}
