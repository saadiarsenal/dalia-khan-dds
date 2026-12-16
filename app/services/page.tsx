import { services } from '@/lib/data';
import ServiceCard from '@/components/ServiceCard';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta({
  path: '/services/',
  title: 'Dental Services in Bayonne, NJ',
  description:
    "General dentistry, orthodontics and dental implant restorations from Dalia Khan, DDS, a general dentist in Bayonne, New Jersey.",
});


export default function Services() {
  return (
    <div className="py-16 px-4">
      <div className="container mx-auto max-w-6xl">
        {/* Header Section */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Services
          </h1>
          <p className="text-2xl text-gray-600">
            The care I provide as a general dentist
          </p>
        </div>

        {/* Services Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          {services.map((service) => (
            <ServiceCard key={service.id} service={service} />
          ))}
        </div>

        {/* Additional Information */}
        <div className="bg-blue-50 rounded-lg p-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Not Sure What You Need?
          </h2>
          <p className="text-gray-700 text-lg leading-relaxed max-w-3xl mx-auto">
            That&apos;s what the first visit is for. I&apos;ll take a careful look, explain what I find in
            plain language, and go through your options with you, including what can wait and what
            shouldn&apos;t.
          </p>
        </div>
      </div>
    </div>
  );
}

