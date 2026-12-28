"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Download,
  ExternalLink,
  Image as ImageIcon,
  MessageCircle,
  Plus,
  Printer,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  PRINT_ORDER_STATUSES,
  formatShortDateTime,
  normalizeWaNumber,
  type PrintCatalogItem,
  type PrintOrderRecord,
  type PrintOrderStatus,
  type PrintPaymentStatus,
} from "@/lib/print-orders";

const PRODUCT_CATEGORIES: PrintCatalogItem["category"][] = [
  "Frame",
  "Print",
  "Passport",
  "Restoration",
  "Gift",
];

async function optimizeCatalogPhoto(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const u = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(u);
      const maxDim = 1200;
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (w > maxDim || h > maxDim) {
        const s = maxDim / Math.max(w, h);
        w = Math.round(w * s);
        h = Math.round(h * s);
      }
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      if (!ctx) return reject(new Error("Canvas unavailable"));
      ctx.drawImage(img, 0, 0, w, h);
      c.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Compression failed"))),
        "image/webp",
        0.86
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(u);
      reject(new Error("Could not read image"));
    };
    img.src = u;
  });
}

export function PrintOrdersAdmin({
  initialOrders,
  initialCatalog,
  studioName,
}: {
  initialOrders: PrintOrderRecord[];
  initialCatalog: PrintCatalogItem[];
  studioName: string;
}) {
  const [tab, setTab] = useState<"orders" | "rates">("orders");
  const [orders, setOrders] = useState<PrintOrderRecord[]>(initialOrders);
  const [catalog, setCatalog] = useState<PrintCatalogItem[]>(initialCatalog);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [savingRates, setSavingRates] = useState(false);
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }

  async function updateOrder(
    id: string,
    patch: { status?: PrintOrderStatus; paymentStatus?: PrintPaymentStatus; adminNote?: string }
  ) {
    setBusyId(id);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/print-orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_order", id, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setOrders((prev) => prev.map((o) => (o.id === id ? data.order : o)));
      notify("Order updated!");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteOrder(order: PrintOrderRecord) {
    if (!window.confirm(`Delete print order ${order.orderCode} (${order.customerName})?`)) {
      return;
    }
    setBusyId(order.id);
    try {
      const res = await fetch(`/api/admin/print-orders?id=${encodeURIComponent(order.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setOrders((prev) => prev.filter((o) => o.id !== order.id));
      notify(`Order ${order.orderCode} deleted.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  }

  async function saveCatalogRates(nextList?: PrintCatalogItem[], customMsg?: string) {
    const target = nextList || catalog;
    setSavingRates(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/print-orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_catalog", catalog: target }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save catalog");
      setCatalog(data.catalog);
      notify(customMsg || "Products & Catalog Photos saved live on /order-prints!");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save catalog");
    } finally {
      setSavingRates(false);
    }
  }

  function handleAddProduct() {
    const newItem: PrintCatalogItem = {
      id: `prod-${Date.now().toString(36)}`,
      name: "New Photo Frame / Product",
      size: "8 x 12 inch",
      category: "Frame",
      price: 399,
      unitLabel: "per frame",
      description: "High quality studio print with premium finish.",
      hasFrameFinish: true,
      popular: false,
      imageUrl: "",
    };
    setCatalog((prev) => [newItem, ...prev]);
    notify("New product added at top! Edit details, upload photo & click Save Catalog.");
  }

  function handleDeleteProduct(idx: number) {
    if (catalog.length <= 1) {
      setErrorMsg("At least 1 product must remain in the catalog.");
      return;
    }
    const item = catalog[idx];
    if (!window.confirm(`Delete product "${item.name}" from catalog?`)) return;
    const next = catalog.filter((_, i) => i !== idx);
    setCatalog(next);
    void saveCatalogRates(next, `Deleted "${item.name}" from catalog.`);
  }

  async function handleUploadProductPhoto(idx: number, file: File | undefined) {
    if (!file) return;
    const item = catalog[idx];
    if (!item) return;

    setUploadingIdx(idx);
    setErrorMsg("");
    try {
      const blob = await optimizeCatalogPhoto(file);
      const form = new FormData();
      form.append("file", new File([blob], `${item.id}.webp`, { type: "image/webp" }));
      form.append("productId", item.id);

      const res = await fetch("/api/admin/print-orders/upload", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Photo upload failed");

      const next = catalog.map((x, i) =>
        i === idx ? { ...x, imageUrl: String(data.url) } : x
      );
      setCatalog(next);
      await saveCatalogRates(next, `Photo uploaded & saved for "${item.name}"!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Photo upload failed");
    } finally {
      setUploadingIdx(null);
    }
  }

  function handleRemoveProductPhoto(idx: number) {
    const next = catalog.map((x, i) => (i === idx ? { ...x, imageUrl: "" } : x));
    setCatalog(next);
    void saveCatalogRates(next, "Product photo removed.");
  }

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (q) {
        const hay = `${o.orderCode} ${o.customerName} ${o.phone} ${o.productName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, statusFilter, search]);

  const stats = useMemo(() => {
    let newCount = 0;
    let readyCount = 0;
    let totalRev = 0;
    for (const o of orders) {
      if (o.status === "new" || o.status === "editing" || o.status === "printing") newCount++;
      if (o.status === "ready") readyCount++;
      if (o.status !== "cancelled") totalRev += Number(o.totalAmount || 0);
    }
    return { total: orders.length, active: newCount, ready: readyCount, totalRev };
  }, [orders]);

  return (
    <div className="space-y-5">
      {/* KPI Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Total Print Orders</div>
          <div className="text-2xl font-semibold mt-1">{stats.total}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">In Progress</div>
          <div className="text-2xl font-semibold mt-1 text-amber-300">{stats.active}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Ready for Pickup</div>
          <div className="text-2xl font-semibold mt-1 text-emerald-400">{stats.ready}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Catalog Products</div>
          <div className="text-2xl font-semibold mt-1 text-sky-300">{catalog.length}</div>
        </div>
      </div>

      {/* Mode Tabs + Public Link */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("orders")}
            className={`px-3.5 py-2 rounded-lg text-xs border transition ${
              tab === "orders"
                ? "bg-amber-500 text-black border-amber-400 font-semibold"
                : "border-white/15 text-neutral-300"
            }`}
          >
            Customer Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("rates")}
            className={`px-3.5 py-2 rounded-lg text-xs border transition ${
              tab === "rates"
                ? "bg-amber-500 text-black border-amber-400 font-semibold"
                : "border-white/15 text-neutral-300"
            }`}
          >
            Products &amp; Catalog Photos ({catalog.length})
          </button>
        </div>

        <Link
          href="/order-prints"
          target="_blank"
          className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 text-amber-200 hover:bg-amber-500/10 px-3 py-2 text-xs font-semibold"
        >
          Open Public /order-prints Page <ExternalLink className="w-3 h-3" />
        </Link>
      </div>

      {toast && (
        <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
          <Check className="w-4 h-4" /> {toast}
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-xs">
          {errorMsg}
        </div>
      )}

      {/* TAB 1: ORDERS LIST */}
      {tab === "orders" && (
        <div className="space-y-4">
          <div className="glass gold p-3 rounded-xl flex flex-wrap items-center gap-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-black/60 border border-amber-500/30 rounded-lg px-3 py-2 text-xs text-white"
            >
              <option value="all">All Statuses</option>
              {PRINT_ORDER_STATUSES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>

            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order code, customer name, mobile or frame size..."
                className="w-full bg-black/55 border border-white/15 rounded-lg pl-8 pr-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="glass gold p-12 rounded-xl text-center space-y-2">
              <Printer className="w-9 h-9 mx-auto text-amber-400/60" />
              <div className="text-sm font-semibold text-white">No Print Orders Yet</div>
              <div className="text-xs muted">
                Customers jab <strong>/order-prints</strong> se photo upload karke frame order
                karenge, toh unki HD photos aur details yahan live aayengi.
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((o) => {
                const waNum = normalizeWaNumber(o.phone);
                const statusInfo =
                  PRINT_ORDER_STATUSES.find((s) => s.id === o.status) ||
                  PRINT_ORDER_STATUSES[0];
                const waMsg = [
                  `Namaste *${o.customerName}* ji! *${studioName}* se aapke print order ka update:`,
                  "",
                  `Order ID: *${o.orderCode}*`,
                  `Item: *${o.productName}* (Qty: ${o.quantity})`,
                  `Status: *${statusInfo.label}* (${statusInfo.hindi})`,
                  `Amount: *\u20B9${o.totalAmount.toLocaleString("en-IN")}* (${o.paymentStatus.toUpperCase()})`,
                  o.status === "ready"
                    ? "\nAapka photo frame studio par pickup ke liye bilkul ready hai! Dhanyawad."
                    : "",
                ]
                  .filter(Boolean)
                  .join("\n");

                return (
                  <div
                    key={o.id}
                    className="glass gold p-4 rounded-xl border border-white/10 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-white/10">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                            {o.orderCode}
                          </span>
                          <strong className="text-sm text-white">{o.customerName}</strong>
                          <span className="text-xs muted">{o.phone}</span>
                          <span className="text-[11px] muted">
                            {"\u2022"} {formatShortDateTime(o.createdAt)}
                          </span>
                        </div>
                        <div className="text-xs text-neutral-200">
                          <strong>{o.productName}</strong> ({o.productSize}) {"\u2022"} Finish:{" "}
                          {o.frameFinish} {"\u2022"} Qty: <strong>{o.quantity}</strong>
                          {o.retouchingAdded && (
                            <span className="ml-2 text-[10px] px-2 py-0.5 rounded bg-sky-500/20 text-sky-300">
                              +Retouching
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] muted">
                          Delivery: {o.deliveryAddress}
                          {o.notes ? ` | Customer Note: "${o.notes}"` : ""}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-lg font-bold text-amber-300">
                          {"\u20B9"}{o.totalAmount.toLocaleString("en-IN")}
                        </div>
                        <div className="text-[10px] uppercase muted">{o.paymentStatus}</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2.5 items-center">
                      {o.photoUrls.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="relative w-20 h-20 rounded-lg overflow-hidden border border-white/15 bg-black group"
                        >
                          <img
                            src={url}
                            alt={`Order photo ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <a
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            download={`${o.orderCode}_photo_${idx + 1}.jpg`}
                            title="Download HD Photo"
                            className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white"
                          >
                            <Download className="w-5 h-5" />
                          </a>
                        </div>
                      ))}
                      <div className="text-[11px] muted">
                        Hover / click photo to download HD file for Photoshop / Print
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          disabled={busyId === o.id}
                          value={o.status}
                          onChange={(e) =>
                            void updateOrder(o.id, {
                              status: e.target.value as PrintOrderStatus,
                            })
                          }
                          className="bg-black/60 border border-amber-500/35 rounded-lg px-2.5 py-1.5 text-xs text-amber-200 font-semibold"
                        >
                          {PRINT_ORDER_STATUSES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>

                        <select
                          disabled={busyId === o.id}
                          value={o.paymentStatus}
                          onChange={(e) =>
                            void updateOrder(o.id, {
                              paymentStatus: e.target.value as PrintPaymentStatus,
                            })
                          }
                          className="bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                        >
                          <option value="unpaid">Payment: Unpaid</option>
                          <option value="advance">Payment: Advance Paid</option>
                          <option value="paid">Payment: Fully Paid</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <a
                          href={`https://wa.me/${waNum}?text=${encodeURIComponent(waMsg)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-xs font-semibold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Update
                        </a>
                        <button
                          type="button"
                          onClick={() => void deleteOrder(o)}
                          className="p-2 rounded-lg border border-white/10 hover:bg-red-500/20 text-red-400"
                          title="Delete order"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PRODUCTS & CATALOG PHOTO MANAGER */}
      {tab === "rates" && (
        <div className="glass gold p-4 rounded-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">
                Products &amp; Catalog Photo Manager
              </h3>
              <p className="text-xs muted">
                Naye products add karein, price/details edit karein aur har product ki catalog
                photo upload karein.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAddProduct}
                className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 text-amber-200 hover:bg-amber-500/15 font-semibold px-3 py-2 text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Add New Product
              </button>

              <button
                type="button"
                disabled={savingRates}
                onClick={() => void saveCatalogRates()}
                className="flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-4 py-2 text-xs"
              >
                <Save className="w-3.5 h-3.5" />
                {savingRates ? "Saving..." : "Save All Products"}
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {catalog.map((item, idx) => (
              <div
                key={item.id}
                className="bg-black/45 p-3.5 rounded-xl border border-white/10 space-y-3 text-xs"
              >
                <div className="flex flex-col md:flex-row gap-3.5">
                  {/* Product Catalog Photo Uploader */}
                  <div className="w-full md:w-32 shrink-0 space-y-2">
                    <div className="relative w-full aspect-[4/3] md:w-32 md:h-24 rounded-lg overflow-hidden border border-white/15 bg-black/70 flex items-center justify-center">
                      {item.imageUrl ? (
                        <>
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveProductPhoto(idx)}
                            title="Remove photo"
                            className="absolute top-1 right-1 p-1 rounded-full bg-red-600/90 text-white"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </>
                      ) : (
                        <div className="text-center text-[10px] muted p-2">
                          <ImageIcon className="w-5 h-5 mx-auto mb-1 opacity-50" />
                          No Photo
                        </div>
                      )}
                    </div>

                    <label className="cursor-pointer w-full flex items-center justify-center gap-1 rounded-lg border border-amber-400/45 text-amber-200 hover:bg-amber-500/15 py-1.5 px-2 text-[11px] font-semibold">
                      <Upload className="w-3 h-3" />
                      {uploadingIdx === idx
                        ? "Uploading..."
                        : item.imageUrl
                          ? "Change Photo"
                          : "Add Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingIdx !== null}
                        className="hidden"
                        onChange={(e) =>
                          void handleUploadProductPhoto(idx, e.target.files?.[0])
                        }
                      />
                    </label>
                  </div>

                  {/* Product Fields */}
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
                    <div className="lg:col-span-4">
                      <label className="text-[10px] muted block mb-0.5">Product Name</label>
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) =>
                          setCatalog((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                          )
                        }
                        className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>

                    <div className="lg:col-span-2">
                      <label className="text-[10px] muted block mb-0.5">Category</label>
                      <select
                        value={item.category}
                        onChange={(e) =>
                          setCatalog((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? {
                                    ...x,
                                    category: e.target.value as PrintCatalogItem["category"],
                                  }
                                : x
                            )
                          )
                        }
                        className="w-full bg-black/60 border border-white/15 rounded-lg px-2 py-1.5 text-white"
                      >
                        {PRODUCT_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="lg:col-span-2">
                      <label className="text-[10px] muted block mb-0.5">Size</label>
                      <input
                        type="text"
                        value={item.size}
                        onChange={(e) =>
                          setCatalog((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, size: e.target.value } : x))
                          )
                        }
                        className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>

                    <div className="lg:col-span-2">
                      <label className="text-[10px] text-amber-300 font-bold block mb-0.5">
                        Price ({"\u20B9"})
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={item.price}
                        onChange={(e) =>
                          setCatalog((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? { ...x, price: Math.max(1, Number(e.target.value) || 1) }
                                : x
                            )
                          )
                        }
                        className="w-full bg-black/60 border border-amber-500/40 rounded-lg px-2.5 py-1.5 text-amber-300 font-bold"
                      />
                    </div>

                    <div className="lg:col-span-2">
                      <label className="text-[10px] muted block mb-0.5">Unit Label</label>
                      <input
                        type="text"
                        value={item.unitLabel}
                        onChange={(e) =>
                          setCatalog((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, unitLabel: e.target.value } : x
                            )
                          )
                        }
                        placeholder="per frame"
                        className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>

                    <div className="sm:col-span-2 lg:col-span-8">
                      <label className="text-[10px] muted block mb-0.5">Short Description</label>
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) =>
                          setCatalog((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, description: e.target.value } : x
                            )
                          )
                        }
                        className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>

                    <div className="sm:col-span-2 lg:col-span-4 flex items-end justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-3 text-[11px]">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(item.popular)}
                            onChange={(e) =>
                              setCatalog((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, popular: e.target.checked } : x
                                )
                              )
                            }
                          />
                          Popular
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(item.hasFrameFinish)}
                            onChange={(e) =>
                              setCatalog((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, hasFrameFinish: e.target.checked } : x
                                )
                              )
                            }
                          />
                          Frame Options
                        </label>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(idx)}
                        title="Delete product"
                        className="p-1.5 rounded-lg border border-white/10 hover:bg-red-500/20 text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}