import { ReactNode } from "react";

export interface GalleryClientProps {
  images: string[];
  className?: string;
  columns?: number;
  lightbox?: boolean;
}

export const GalleryClient: React.FC<GalleryClientProps> = ({
  images,
  className,
  columns = 3,
  lightbox = false,
}) => {
  const rows: string[][] = [];
  for (let i = 0; i < images.length; i += columns) {
    rows.push(images.slice(i, i + columns));
  }

  return (
    <div className={cn("grid gap-6", className)}>
      {rows.map((row, rowIndex) => (
        <div key={rowIndex} className="grid grid-cols-[auto_1fr] gap-4">
          {row.map((image, imgIndex) => (
            <div
              key={imgIndex}
              className="rounded-xl overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => {
                if (lightbox) {
                  // Lightbox preview would open here
                  console.log("Lightbox open for:", image);
                }
              }}
            >
              <img
                src={image}
                alt={`Gallery image ${rowIndex}-${imgIndex}`}
                className="w-full h-[250px] object-cover loading=lazy"
                decoding="async"
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};