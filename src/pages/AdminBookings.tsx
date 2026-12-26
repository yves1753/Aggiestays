import { FormEvent, useEffect, useState } from "react";
import { Seo } from "@/components/Seo";
import { adminListBookings, adminUpdateBooking, type Booking } from "@/lib/api";
import { formatTzs, formatUsd } from "@/data/pricing";

const KEY_STORAGE = "aggiestays-admin-key";

export default function AdminBookingsPage() {
  const [adminKey, setAdminKey] = useState(() => sessionStorage.getItem(KEY_STORAGE) || "");
  const [inputKey, setInputKey] = useState("");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = async (key: string) => {
    setLoading(true);
    setError("");
    try {
      const data = await adminListBookings(key);
      setBookings(data.bookings);
      sessionStorage.setItem(KEY_STORAGE, key);
      setAdminKey(key);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load bookings");
      setAdminKey("");
      sessionStorage.removeItem(KEY_STORAGE);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (adminKey) load(adminKey);
    // Load once when the saved admin key is present.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = (e: FormEvent) => {
    e.preventDefault();
    load(inputKey);
  };

  const act = async (id: string, action: "confirm" | "cancel") => {
    try {
      const updated = await adminUpdateBooking(adminKey, id, action);
      setBookings((current) => current.map((b) => (b.id === updated.id ? updated : b)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  };

  return (
    <>
      <Seo title="Manage bookings — Aggiestays" description="Host booking tools." path="/admin" noindex />
      <section className="container-luxe py-12">
        <h1 className="font-display text-4xl font-bold">Bookings</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">
          Confirm cash bookings before the guest stays. Card and mobile money bookings confirm automatically after a successful charge.
        </p>

        {!adminKey ? (
          <form onSubmit={login} className="mt-8 max-w-md bg-card border border-border/60 rounded-2xl p-6 space-y-4">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Admin key
              </span>
              <input
                type="password"
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                className="w-full bg-transparent border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-gold"
              />
            </label>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <button type="submit" className="w-full bg-primary text-primary-foreground py-2.5 rounded-full font-semibold">
              {loading ? "Checking…" : "Open bookings"}
            </button>
          </form>
        ) : (
          <div className="mt-8 overflow-x-auto">
            {error && <p className="text-sm text-destructive mb-4">{error}</p>}
            <table className="w-full text-sm bg-card border border-border/60 rounded-2xl overflow-hidden">
              <thead className="bg-muted/60 text-left">
                <tr>
                  <th className="p-3 font-semibold">Guest</th>
                  <th className="p-3 font-semibold">Stay</th>
                  <th className="p-3 font-semibold">Pay</th>
                  <th className="p-3 font-semibold">Status</th>
                  <th className="p-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {bookings.length === 0 && (
                  <tr>
                    <td className="p-4 text-muted-foreground" colSpan={5}>
                      {loading ? "Loading…" : "No bookings yet."}
                    </td>
                  </tr>
                )}
                {bookings.map((b) => (
                  <tr key={b.id} className="border-t border-border/60 align-top">
                    <td className="p-3">
                      <div className="font-semibold">{b.guestName}</div>
                      <div className="text-muted-foreground">{b.email}</div>
                      <div className="text-muted-foreground">{b.phone}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-semibold">{b.apartmentName}</div>
                      <div>{b.checkIn} → {b.checkOut}</div>
                      <div className="text-muted-foreground">{b.guests} guests · {b.nights} nights</div>
                    </td>
                    <td className="p-3">
                      <div className="capitalize">{b.paymentMethod.replace("_", " ")}</div>
                      <div>{formatUsd(b.amountUsd)}</div>
                      <div className="text-muted-foreground">{formatTzs(b.amountTzs)}</div>
                    </td>
                    <td className="p-3 font-semibold">{b.status.replace("_", " ")}</td>
                    <td className="p-3 space-y-2">
                      {b.status === "pending_confirmation" && (
                        <button
                          type="button"
                          onClick={() => act(b.id, "confirm")}
                          className="block w-full bg-gold text-gold-foreground rounded-full px-3 py-1.5 font-semibold"
                        >
                          Confirm
                        </button>
                      )}
                      {b.status !== "cancelled" && b.status !== "confirmed" && (
                        <button
                          type="button"
                          onClick={() => act(b.id, "cancel")}
                          className="block w-full border border-border rounded-full px-3 py-1.5"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              type="button"
              onClick={() => load(adminKey)}
              className="mt-4 text-sm font-semibold text-gold"
            >
              Refresh
            </button>
          </div>
        )}
      </section>
    </>
  );
}
