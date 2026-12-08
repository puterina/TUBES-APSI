"use client";

import React, { useState } from "react";
import {
  Boxes,
  Plus,
  Search,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowDownLeft,
  ArrowUpRight,
  History,
  Bell,
  X,
  PackageCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { MOCK_STOCK_ITEMS } from "@/lib/mock-data";
import { StockItem, StockMutationLog } from "@/types";

const INITIAL_MUTATIONS: StockMutationLog[] = [
  {
    id: "mut-1",
    stockItemId: "stk-1",
    itemName: "Smart Tumbler Stainless LED 500ml (Navy)",
    sku: "TMB-LED-500-NVY",
    mutationType: "MASUK",
    quantity: 500,
    previousStock: 950,
    newStock: 1450,
    reference: "PO-VEN-2026-019 (CV Cahaya Tumbler)",
    recordedBy: "Rian Ramadhan (Procurement)",
    createdAt: "Hari ini, 09:15 WIB",
  },
  {
    id: "mut-2",
    stockItemId: "stk-3",
    itemName: "Notebook Agenda Kulit PU A5 + Pen Metal",
    sku: "ATK-NB-A5-PU",
    mutationType: "KELUAR",
    quantity: 200,
    previousStock: 285,
    newStock: 85,
    reference: "ORD-2026-0001 (Bank Mandiri)",
    recordedBy: "Rian Ramadhan (Procurement)",
    createdAt: "Hari ini, 10:30 WIB",
  },
];

export default function RealTimeStockPage() {
  const { activeRole, currentUser } = useAuth();
  const [stockItems, setStockItems] = useState<StockItem[]>(MOCK_STOCK_ITEMS);
  const [mutations, setMutations] = useState<StockMutationLog[]>(INITIAL_MUTATIONS);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");

  // Modal Form Mutasi Stok state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState(MOCK_STOCK_ITEMS[0].id);
  const [mutationType, setMutationType] = useState<"MASUK" | "KELUAR">("KELUAR");
  const [quantity, setQuantity] = useState<number>(50);
  const [reference, setReference] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  // Notifikasi Stok Menipis & Sukses
  const [lowStockNotification, setLowStockNotification] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const lowStockItems = stockItems.filter((item) => item.currentStock <= item.minStock);

  const handleOpenMutationModal = (itemId?: string) => {
    if (itemId) setSelectedItemId(itemId);
    setFormError(null);
    setReference("");
    setQuantity(50);
    setIsModalOpen(true);
  };

  const handleSaveMutation = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const targetItem = stockItems.find((i) => i.id === selectedItemId);
    if (!targetItem) {
      setFormError("Barang tidak ditemukan.");
      return;
    }

    // Validasi data dan jumlah stok
    if (!quantity || quantity <= 0) {
      setFormError("Jumlah mutasi harus lebih besar dari 0.");
      return;
    }
    if (!reference.trim()) {
      setFormError("Referensi (No. PO / No. Order / Keterangan) wajib diisi.");
      return;
    }
    if (mutationType === "KELUAR" && quantity > targetItem.currentStock) {
      setFormError(
        `Stok tidak mencukupi! Stok tersedia saat ini hanya ${targetItem.currentStock} ${targetItem.unit}.`
      );
      return;
    }

    const previousStock = targetItem.currentStock;
    const newStock =
      mutationType === "MASUK" ? previousStock + quantity : previousStock - quantity;

    // Perbarui stok secara real-time
    setStockItems((prev) =>
      prev.map((item) =>
        item.id === targetItem.id
          ? { ...item, currentStock: newStock, lastUpdated: "Baru saja" }
          : item
      )
    );

    // Catat riwayat mutasi
    const newLog: StockMutationLog = {
      id: `mut-${Date.now()}`,
      stockItemId: targetItem.id,
      itemName: targetItem.name,
      sku: targetItem.sku,
      mutationType,
      quantity,
      previousStock,
      newStock,
      reference: reference.trim(),
      recordedBy: `${currentUser.name} (${activeRole})`,
      createdAt: "Baru saja",
    };
    setMutations((prev) => [newLog, ...prev]);

    setIsModalOpen(false);
    setSuccessMessage(
      `Mutasi ${mutationType} sebanyak ${quantity} ${targetItem.unit} untuk "${targetItem.name}" berhasil disimpan. Stok terbaru langsung tersinkronisasi ke Sales.`
    );
    setTimeout(() => setSuccessMessage(null), 5000);

    // Tandai Stok Menipis dan kirim notifikasi jika <= batas minimum
    if (newStock <= targetItem.minStock) {
      setLowStockNotification(
        `Notifikasi Stok Menipis: "${targetItem.name}" (${targetItem.sku}) kini tersisa ${newStock} ${targetItem.unit} (di bawah batas minimum ${targetItem.minStock} ${targetItem.unit}). Segera lakukan restock ke vendor!`
      );
    }
  };

  const filteredStock = stockItems.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "ALL" || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Boxes className="text-brand-600" />
            Real Time Stock & Mutasi Gudang
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
              Live Sync ke Sales
            </span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Pemantauan daftar stok, batas minimum, pencatatan mutasi stok masuk/keluar, dan notifikasi stok menipis.
          </p>
        </div>

        {(activeRole === "PROCUREMENT" || activeRole === "MANAGER" || activeRole === "ADMIN") && (
          <button
            onClick={() => handleOpenMutationModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-brand-600 hover:bg-brand-700 text-white shadow-md shadow-brand-500/20 transition-all"
          >
            <Plus size={16} />
            Catat Mutasi Stok
          </button>
        )}
      </div>

      {/* Notifikasi Stok Menipis */}
      {(lowStockNotification || lowStockItems.length > 0) && (
        <div className="p-4 rounded-2xl bg-rose-50/90 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300 shrink-0">
              <Bell size={18} className="animate-bounce" />
            </div>
            <div className="text-xs space-y-1">
              <strong className="text-rose-800 dark:text-rose-300 text-sm block">
                ⚠️ Notifikasi Stok Menipis ({lowStockItems.length} Item di Bawah Batas Minimum)
              </strong>
              <p className="text-rose-700 dark:text-rose-400">
                {lowStockNotification ||
                  `Terdapat ${lowStockItems.length} item (${lowStockItems
                    .map((i) => i.name)
                    .join(", ")}) yang menyentuh atau di bawah batas minimum stok.`}
              </p>
            </div>
          </div>
          {lowStockNotification && (
            <button
              onClick={() => setLowStockNotification(null)}
              className="text-rose-400 hover:text-rose-600"
            >
              <X size={16} />
            </button>
          )}
        </div>
      )}

      {/* Success Toast */}
      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Filter & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm w-full">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari SKU atau nama barang..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs md:text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {["ALL", "TUMBLER", "T_SHIRT", "ATK", "GIFTBOX"].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                selectedCategory === cat
                  ? "bg-brand-600 text-white"
                  : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              }`}
            >
              {cat === "ALL" ? "Semua Kategori" : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Daftar Stok & Batas Minimum */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-x-auto">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <PackageCheck size={16} className="text-brand-600" />
          Daftar Stok Barang & Batas Minimum ({filteredStock.length} SKU)
        </h2>

        <table className="w-full text-left text-xs md:text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold text-[11px] uppercase tracking-wider">
              <th className="py-3 px-3">SKU & Nama Barang</th>
              <th className="py-3 px-3">Lokasi Gudang</th>
              <th className="py-3 px-3">Stok Tersedia</th>
              <th className="py-3 px-3">Batas Minimum</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3">Update</th>
              <th className="py-3 px-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredStock.map((item) => {
              const isCritical = item.currentStock < item.minStock * 0.5;
              const isLow = item.currentStock <= item.minStock;

              return (
                <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-900 dark:text-white">{item.name}</div>
                    <div className="text-[11px] font-mono text-slate-400">
                      {item.sku} • {item.category}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                    {item.warehouseLocation}
                  </td>
                  <td className="py-3 px-3 font-extrabold text-slate-900 dark:text-white">
                    {item.currentStock.toLocaleString("id-ID")} {item.unit}
                  </td>
                  <td className="py-3 px-3 text-slate-500">
                    {item.minStock.toLocaleString("id-ID")} {item.unit}
                  </td>
                  <td className="py-3 px-3">
                    {isCritical ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-400">
                        <AlertTriangle size={12} />
                        Stok Menipis (Kritis)
                      </span>
                    ) : isLow ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-400">
                        <Clock size={12} />
                        Stok Menipis
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400">
                        <CheckCircle2 size={12} />
                        Stok Aman
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-500">{item.lastUpdated}</td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => handleOpenMutationModal(item.id)}
                      className="px-3 py-1 rounded-lg text-xs font-semibold bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 transition-colors"
                    >
                      Catat Mutasi
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Riwayat Mutasi Stok */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-x-auto">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <History size={16} className="text-brand-600" />
          Riwayat Mutasi Stok ({mutations.length} Transaksi)
        </h2>

        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
              <th className="py-2.5 px-3">Barang & SKU</th>
              <th className="py-2.5 px-3">Jenis Mutasi</th>
              <th className="py-2.5 px-3">Jumlah</th>
              <th className="py-2.5 px-3">Perubahan Stok</th>
              <th className="py-2.5 px-3">Referensi</th>
              <th className="py-2.5 px-3">Dicatat Oleh</th>
              <th className="py-2.5 px-3 text-right">Waktu</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {mutations.map((mut) => (
              <tr key={mut.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                <td className="py-3 px-3">
                  <div className="font-semibold text-slate-900 dark:text-white">{mut.itemName}</div>
                  <div className="text-[10px] font-mono text-slate-400">{mut.sku}</div>
                </td>
                <td className="py-3 px-3">
                  {mut.mutationType === "MASUK" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <ArrowDownLeft size={12} />
                      MASUK
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                      <ArrowUpRight size={12} />
                      KELUAR
                    </span>
                  )}
                </td>
                <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                  {mut.mutationType === "MASUK" ? "+" : "-"}
                  {mut.quantity.toLocaleString("id-ID")}
                </td>
                <td className="py-3 px-3 text-slate-600 dark:text-slate-300 font-mono">
                  {mut.previousStock} → <strong>{mut.newStock}</strong>
                </td>
                <td className="py-3 px-3 font-medium text-brand-600 dark:text-brand-400">
                  {mut.reference}
                </td>
                <td className="py-3 px-3 text-slate-600 dark:text-slate-400">{mut.recordedBy}</td>
                <td className="py-3 px-3 text-right text-slate-400">{mut.createdAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Form Mutasi Stok */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 relative">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X size={20} />
            </button>

            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
              Form Mutasi Stok
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Isi jenis mutasi, jumlah, dan referensi untuk memperbarui stok secara real-time.
            </p>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle size={15} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveMutation} className="space-y-4 text-xs md:text-sm">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Pilih Barang *
                </label>
                <select
                  value={selectedItemId}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {stockItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} (Sisa: {item.currentStock} {item.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Jenis Mutasi *
                  </label>
                  <select
                    value={mutationType}
                    onChange={(e) => setMutationType(e.target.value as "MASUK" | "KELUAR")}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                  >
                    <option value="MASUK">MASUK (+ Restock)</option>
                    <option value="KELUAR">KELUAR (- Produksi)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Jumlah *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Referensi (No. PO / No. Order / Keterangan) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: ORD-2026-0001 atau PO-VEN-2026-021"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold shadow-md shadow-brand-500/20"
                >
                  Simpan Mutasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
