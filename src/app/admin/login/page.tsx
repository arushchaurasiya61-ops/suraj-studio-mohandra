import type { Metadata } from 'next';
import { AdminLogin } from '@/components/AdminLogin';

export const metadata: Metadata = {
  title: 'Admin Login',
  robots: { index: false, follow: false },
};

export default function Login() {
  return (
    <main className="section">
      <div className="container" style={{ maxWidth: 520 }}>
        <h1>Admin Login</h1>
        <AdminLogin />
      </div>
    </main>
  );
}
