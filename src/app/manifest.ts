import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DompetKu — Catatan Keuangan Pribadi",
    short_name: "DompetKu",
    description:
      "Aplikasi pelacakan pemasukan, pengeluaran, multi-dompet, anggaran bulanan, dan pengingat transaksi rutin dalam Rupiah.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FFF8F4",
    theme_color: "#932C17",
    lang: "id",
    categories: ["finance", "productivity"],
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Transaksi",
        short_name: "Transaksi",
        description: "Lihat dan catat transaksi harian",
        url: "/transactions",
        icons: [
          {
            src: "/icons/icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
      {
        name: "Dompet",
        short_name: "Dompet",
        description: "Kelola saldo multi-dompet",
        url: "/wallets",
        icons: [
          {
            src: "/icons/icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
      {
        name: "Anggaran",
        short_name: "Anggaran",
        description: "Pantau batas anggaran bulanan",
        url: "/budgets",
        icons: [
          {
            src: "/icons/icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
        ],
      },
    ],
  };
}
