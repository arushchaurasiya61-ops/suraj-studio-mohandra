import WhatsAppButton from "@/components/WhatsAppButton";
import GalleryClient from "@/components/GalleryClient";

const portfolioImages = [
  "/placeholder-1.jpg",
  "/placeholder-2.jpg",
  "/placeholder-3.jpg",
  "/placeholder-4.jpg",
  "/placeholder-5.jpg",
  "/placeholder-6.jpg",
  "/placeholder-7.jpg",
  "/placeholder-8.jpg",
  "/placeholder-9.jpg",
];

export default function PortfolioPage() {
  return (
    <main className="py-24 bg-gray-900/80">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-4xl font-bold text-center mb-12">
          Wedding Portfolio
        </h2>

        <GalleryClient
          images={portfolioImages}
          columns={3}
          className="mb-12"
          lightbox
        />

        <WhatsAppButton
          message="View more weddings"
          className="bg-green-600/90 hover:bg-green-700"
        >
          View More
        </WhatsAppButton>
      </div>
    </main>
  );
}