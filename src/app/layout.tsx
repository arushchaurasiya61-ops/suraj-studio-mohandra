import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Suraj Studio Mohandra — Wedding Photography & Cinematic Films",
  description:
    "Premium wedding photography and cinematic films in Mohandra, Madhya Pradesh. Book your wedding date online.",
};

export default function RootLayout({
  children,
}: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-900/80 min-h-screen">
        <Navbar />
        <main className="max-w-7xl mx-auto p-6">
          {children}
        </main>
        <footer className="mt-12 border-t border-white/10 py-8 bg-gray-900/80">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <h4 className="font-bold mb-4">Suraj Studio Mohandra</h4>
                <p className="text-muted/60 text-sm">
                  Premium wedding photography and cinematic films in Mohandra, MP
                </p>
              </div>
              <div>
                <h4 className="font-bold mb-4">Contact</h4>
                <ul className="space-y-2 text-muted/60 text-sm">
                  <li>Mohandra, Madhya Pradesh</li>
                  <li>9752579532</li>
                  <li>9131590791</li>
                </ul>
              </div>
              <div>
                <h4 className="font-bold mb-4">Follow</h4>
                <div className="flex gap-4">
                  <a
                    href="https://instagram.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted/60 hover:text-white transition-colors"
                  >
                    Instagram
                  </a>
                  <a
                    href="https://facebook.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted/60 hover:text-white transition-colors"
                  >
                    Facebook
                  </a>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-white/10 text-center text-muted/50 text-sm">
            &copy; {new Date().getFullYear()} Suraj Studio Mohandra
          </div>
        </footer>
      </body>
    </html>
  );
}