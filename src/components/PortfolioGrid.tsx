import { useEffect, useState } from "react";

export interface ModalPhoto {
  id: string;
  src: string;
  category: string;
  fileName: string;
}

export interface PortfolioGridProps {
  images: {
    src: string;
    category: string;
    fileName: string;
  }[];
  columns?: number;
}

export const PortfolioGrid: React.FC<PortfolioGridProps> = ({
  images,
  columns = 3,
}) => {
  const [openModal, setOpenModal] = useState(false);
  const [modalPhotos, setModalPhotos] = useState<ModalPhoto[]>([]);
  const [modalIndex, setModalIndex] = useState(0);

  // Build modal data from filtered items
  const modalData = useState(() => {
    return images.map((img, index) => ({
      id: `${index}`,
      src: img.src,
      category: img.category,
      fileName: img.fileName,
    }));
  });

  // Initialize modal state from filtered data
  useEffect(() => {
    if (images.length > 0) {
      setModalPhotos(modalData[0]);
      setModalIndex(0);
    }
  }, [images.length]);

  const handleOpenModal = (index: number) => {
    setModalIndex(index);
    setOpenModal(true);
  };

  const handleCloseModal = () => {
    setOpenModal(false);
  };

  const handlePrev = () => {
    if (modalIndex > 0) {
      setModalIndex(modalIndex - 1);
    }
  };

  const handleNext = () => {
    if (modalIndex < modalPhotos.length - 1) {
      setModalIndex(modalIndex + 1);
    }
  };

  if (modalPhotos.length === 0) {
    return null;
  }

  return (
    <div>
      <div
        className="grid gap-6"
        style={{ gridTemplateColumns: `repeat(auto-fill, minmax(250px, 1fr))` }}
      >
        {modalPhotos.map((photo, index) => (
          <div
            key={photo.id}
            className="rounded-xl overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
            onClick={() => handleOpenModal(index)}
          >
            <img
              src={photo.src}
              alt={photo.fileName}
              className="w-full h-[250px] object-cover loading=lazy"
              decoding="async"
            />
          </div>
        ))}
      </div>

      {/* Lightbox modal */}
      {openModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          onClick={handleCloseModal}
        >
          <button
            type="button"
            className="absolute top-4 left-4 text-white text-2xl hover:text-gray-200"
            onClick={handleCloseModal}
            aria-label="Close modal"
          >
            ✕
          </button>

          <button
            type="button"
            className="absolute top-4 right-4 text-white text-2xl hover:text-gray-200"
            onClick={handlePrev}
            aria-label="Previous"
          >
            ‹
          </button>

          <button
            type="button"
            className="absolute top-4 right-10 text-white text-2xl hover:text-gray-200"
            onClick={handleNext}
            aria-label="Next"
          >
            ›
          </button>

          <div className="relative w-full max-w-4xl">
            <img
              src={modalPhotos[modalIndex].src}
              alt={modalPhotos[modalIndex].fileName}
              className="max-h-[80vh] object-contain rounded-lg border-2 border-white/20 shadow-xl"
            />
            <div
              className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white text-center"
            >
              {modalIndex + 1} / {modalPhotos.length}
            </div>
            <div
              className="absolute bottom-2 left-1/2 -translate-x-1/2 text-white text-sm"
            >
              Click to close or press Escape
            </div>
          </div>
        </div>
      )}
    </div>
  );
};