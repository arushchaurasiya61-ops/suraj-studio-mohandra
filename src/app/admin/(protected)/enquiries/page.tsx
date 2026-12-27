import Link from "next/link";

import { db } from "@/lib/supabase";
import { EnquiriesAdmin, type EnquiryItem } from "@/components/EnquiriesAdmin";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage() {
  const { data, error } = await db()
    .from("bookings")
    .select(
      "id,name,mobile,whatsapp,email,event_type,event_date,location,budget,message,status,created_at"
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) throw new Error(error.message);

  const enquiries = (data || []) as EnquiryItem[];

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Enquiries</h1>
          <p className="muted">
            Live website leads & booking enquiries from Supabase. Reply on
            WhatsApp or send to Billing ERP.
          </p>
        </div>

        <Link href="/admin/billing" className="btn btn-primary">
          Open Billing ERP
        </Link>
      </div>

      <EnquiriesAdmin initialEnquiries={enquiries} />
    </>
  );
}