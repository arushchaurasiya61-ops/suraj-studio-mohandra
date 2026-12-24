import { db } from "@/lib/supabase";
import type { Booking } from "@/lib/bookings";
import { BookingsAdmin } from "@/components/BookingsAdmin";

export const dynamic = "force-dynamic";

export default async function BookingsPage() {
  const { data, error } = await db()
    .from("bookings")
    .select(
      "id,name,mobile,whatsapp,email,event_type,event_date,location,budget,message,status,created_at,updated_at"
    )
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) {
    throw new Error(error.message);
  }

  const bookings = (data || []) as Booking[];

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Bookings</h1>
          <p className="muted">
            Enquiries from the website booking form, newest first. Update the
            status as you follow up.
          </p>
        </div>
      </div>

      <BookingsAdmin initialBookings={bookings} />
    </>
  );
}
