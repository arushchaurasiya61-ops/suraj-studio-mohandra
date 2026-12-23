import WhatsAppButton from "@/components/WhatsAppButton";

export default function ServicesPage() {
  const services = [
    {
      title: "Pre-Wedding Shoot",
      description: "Capturing your love story before the big day in beautiful locations",
      price: "Starting from ₹15,000",
    },
    {
      title: "Wedding Photography",
      description: "Full-day coverage of your wedding ceremonies and moments",
      price: "Starting from ₹22,000",
    },
    {
      title: "Cinematic Wedding Film",
      description: "10-minute cinematic film of your wedding day",
      price: "Starting from ₹35,000",
    },
    {
      title: "Drone Coverage",
      description: "Aerial shots of your venue and ceremonies",
      price: "Starting from ₹10,000",
    },
    {
      title: "Album Design",
      description: "Custom designed wedding albums in various sizes",
      price: "Starting from ₹8,000",
    },
  ];

  return (
    <main className="section bg-gray-900/80">
      <div className="container">
        <h2 className="text-4xl font-bold text-center mb-12">
          Our Services
        </h2>

        <div className="grid md:grid-cols-2 gap-6">
          {services.map((service) => (
            <div
              key={service.title}
              className="glass gold card p-6 border-t border-primary/20"
              style={{
                borderColor: "rgba(212,175,55,0.2)",
              }}
            >
              <h3 className="text-2xl font-bold mb-2">{service.title}</h3>
              <p className="text-muted/60 text-sm mb-4">{service.description}</p>
              <p className="text-3xl font-extrabold">{service.price}</p>
            </div>
          ))}
        </div>

        <WhatsAppButton
          message="Book our services"
          className="mt-8 bg-green-600/90 hover:bg-green-700"
        >
          Contact Us
        </WhatsAppButton>
      </div>
    </main>
  );
}