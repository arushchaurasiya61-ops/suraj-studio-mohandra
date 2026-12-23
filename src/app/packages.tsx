import WhatsAppButton from "@/components/WhatsAppButton";

export default function PackagesPage() {
  const packages = [
    {
      name: "Silver",
      price: "₹22,000",
      features: [
        "3-hour coverage",
        "50+ edited photos",
        "Digital gallery",
      ],
    },
    {
      name: "Gold",
      price: "₹45,000",
      features: [
        "5-hour coverage",
        "150+ edited photos",
        "2 pre-wedding shoots",
        "Digital gallery",
        "Online proofing",
      ],
    },
    {
      name: "Royal",
      price: "₹88,000",
      features: [
        "Full-day coverage",
        "300+ edited photos",
        "3 pre-wedding shoots",
        "Cinematic wedding film (10 min)",
        "Drone footage",
        "Album (10x12 inch)",
        "Digital gallery",
        "Online proofing",
      ],
    },
  ];

  return (
    <main className="py-24 bg-gray-900/80">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-4xl font-bold text-center mb-12">
          Our Photography Packages
        </h2>

        <div className="grid md:grid-cols-3 gap-6">
          {packages.map((pkg) => (
            <div
              key={pkg.name}
              className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 transition-transform hover:scale-[1.02]"
            >
              <h3 className="text-2xl font-bold mb-4">{pkg.name}</h3>
              <p className="text-3xl font-extrabold mb-6">{pkg.price}</p>
              <ul className="space-y-3 text-muted/60 text-sm">
                {pkg.features.map((feature) => (
                  <li key={feature}>
                    <svg
                      className="w-4 h-4 text-primary mr-2 inline-flex items-center"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path
                        d="M9 18c1.66 0 3.32-.81 4.5-2.09V11a6.987 6.987 0 0 0-.58-3.23 3 3 0 0 0-2.29-.88 6.993 6.993 0 0 0-3.77 2.17A3.003 3.003 0 0 0 9 18zM9 13c-2.37 0-4.46 1.48-5.33 3.57.18.38.36.77.53 1.16.45.76.87 1.5 1.35 2.13a5.968 5.968 0 0 0 1.18 1.06 5.998 5.998 0 0 0 1.03-.95c.18-.38.36-.77.53-1.16.28-.75.53-1.51.78-2.25.55-.15 1.04-.08 1.38.31.35.42.69.9.98 1.07.76.82 1.56 1.37 2.15 1.85.59.48 1.26.77 1.68.89.42.11.84.06 1.25-.08.95-.33 1.78-1.08 2.23-2.1.18-.36.28-.73.28-1.13 0-.93-.29-1.76-1.02-2.16.66-.36 1.34-.6 2.08-.6 1.07 0 2.13.45 2.98 1.3.54.55.92 1.25 1.19 2.09.08.21.08.43.08.63v.06c0 1.33-.03 2.56-.08 3.69a3.073 3.073 0 0 0 1.16 1.07 6.948 6.948 0 0 0 2.09-.68 3.053 3.053 0 0 0 .69-1.99 6.967 6.967 0 0 0-.69-3.18 3 3 0 0 0-2.29-.88A6.986 6.986 0 0 0 12 6c-2.37 0-4.46 1.48-5.33 3.57.18.38.36.77.53 1.16.45.76.87 1.5 1.35 2.13a5.968 5.968 0 0 0 1.18 1.06 5.998 5.998 0 0 0 1.03-.95c.18-.38.36-.77.53-1.16.28-.75.53-1.51.78-2.25.55-.15 1.04-.08 1.38.31.35.42.69.9.98 1.07.76.82 1.56 1.37 2.15 1.85.59.48 1.26.77 1.68.89.42.11.84.06 1.25-.08.95-.33 1.78-1.08 2.23-2.1.18-.36.28-.73.28-1.13z"
                      />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <WhatsAppButton
          message="Select my package"
          className="mt-8 bg-green-600/90 hover:bg-green-700"
        >
          BOOK NOW
        </WhatsAppButton>
      </div>
    </main>
  );
}