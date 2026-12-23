const services = [
  { id: 1, name: "Haircut", duration: 30, price: 300 },
  { id: 2, name: "Beard Trim", duration: 15, price: 150 },
  { id: 3, name: "Hair Colour", duration: 90, price: 1200 },
];

export default function ServicesPage() {
  return (
    <main className="p-10">
      <h1 className="text-3xl font-bold">Our Services</h1>

      <ul className="mt-6 space-y-3">
        {services.map((service) => (
          <li key={service.id} className="rounded border p-4">
            <h2 className="font-semibold">{service.name}</h2>
            <p>
              {service.duration} min · ₹{service.price}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}