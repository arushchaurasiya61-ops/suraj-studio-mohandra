import { ReactNode } from "react";

export interface WhatsAppButtonProps {
  message: string;
  children?: ReactNode;
  className?: string;
}

export const WhatsAppButton: React.FC<WhatsAppButtonProps> = ({
  message,
  children,
  className,
}) => {
  const phoneNumber = "9131590791"; // From footer

  return (
    <a
      href={`https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "bg-green-600 text-white px-6 py-3 rounded-full font-medium hover:bg-green-700 transition-colors flex items-center gap-2",
        className
      )}
    >
      <svg
        className="w-5 h-5"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path
          d="M17.79 2.79a9 9 0 1 1 2.88 12.74 5.3 5.3 0 0 0 1.48-5.52 9.5 9.5 0 0 0-7.78-7.78zM9.38 4h5.24c.71 0 1.29.58 1.29 1.29v11.55c0 .71-.58 1.29-1.29 1.29H7.08c-.71 0-1.29-.58-1.29-1.29V5.68c0-.71.58-1.29 1.29-1.29z"
        />
      </svg>
      {children || "WhatsApp Us"}
    </a>
  );
};