import type { Metadata } from 'next';
import { BookingForm } from '@/components/BookingForm';

export const metadata: Metadata = {
  title: 'Book Your Event — Check Availability',
  description:
    'Share your event date, location and the services you need to check availability with Suraj Studio Mohandra, Mohandra, Madhya Pradesh.',
  alternates: { canonical: '/booking' },
};

export default function Booking() {
  return (
    <main className="section">
      <div className="container" style={{ maxWidth: 760 }}>
        <h1>Book Your Event</h1>
        <p className="muted">
          Share your event date, venue or city, and the services you&apos;re interested in. We&apos;ll use
          those details to check availability and discuss your options. Submitting the form sends an enquiry;
          it doesn&apos;t reserve your date.
        </p>
        <BookingForm />
      </div>
    </main>
  );
}
