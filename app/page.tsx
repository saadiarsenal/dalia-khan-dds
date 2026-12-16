import Hero from '@/components/Hero';
import ServiceCard from '@/components/ServiceCard';
import { services, aboutContent, benefits } from '@/lib/data';
import Link from 'next/link';
import { pageMeta, siteName } from '@/lib/site';

export const metadata = {
  ...pageMeta({
    path: '/',
    title: 'General Dentist in Bayonne, NJ',
    description:
      "I'm Dalia Khan, DDS, a general dentist in Bayonne, New Jersey, and an NYU dental school graduate. Checkups, fillings, orthodontics and implant restorations, explained clearly.",
  }),
  title: { absolute: `${siteName} | General Dentist in Bayonne, NJ` },
};

export default function Home() {
  const featuredServices = services.slice(0, 3);

  return (
    <div>
      <Hero />
      
      {/* About Preview Section */}
      <section className="py-16 px-4 bg-white">
        <div className="container mx-auto max-w-6xl">
          <h2 className="text-4xl font-bold text-gray-900 mb-4 text-center">
            {aboutContent.title}
          </h2>
          <p className="text-xl text-gray-600 mb-6 text-center">
            {aboutContent.subtitle}
          </p>
          <p className="text-gray-700 text-lg leading-relaxed max-w-3xl mx-auto mb-8 text-center">
            {aboutContent.description}
          </p>
          <div className="text-center">
            <Link
              href="/about"
              className="inline-block text-blue-600 font-semibold hover:text-blue-700 transition-colors"
            >
              Learn More →
            </Link>
          </div>
        </div>
      </section>

      {/* Services Preview Section */}
      <section className="py-16 px-4 bg-gray-50">
        <div className="container mx-auto max-w-6xl">
          <h2 className="text-4xl font-bold text-gray-900 mb-4 text-center">
            How I Can Help
          </h2>
          <p className="text-xl text-gray-600 mb-12 text-center">
            The care I provide
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {featuredServices.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
          <div className="text-center mt-8">
            <Link
              href="/services"
              className="inline-block text-blue-600 font-semibold hover:text-blue-700 transition-colors"
            >
              View All Services →
            </Link>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 px-4 bg-white">
        <div className="container mx-auto max-w-6xl">
          <h2 className="text-4xl font-bold text-gray-900 mb-4 text-center">
            My Approach
          </h2>
          <p className="text-xl text-gray-600 mb-12 text-center">
            What to expect when you see me
          </p>
          <p className="text-gray-700 text-lg leading-relaxed max-w-3xl mx-auto mb-12 text-center">
            I&apos;d rather spend an extra few minutes answering your questions than have you leave
            unsure about your own treatment. Here&apos;s how I try to make every visit work for you.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {benefits.map((benefit) => (
              <div key={benefit.id} className="bg-gray-50 rounded-lg p-6">
                <h3 className="text-2xl font-bold text-gray-900 mb-4">{benefit.title}</h3>
                <p className="text-gray-700 leading-relaxed">{benefit.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

