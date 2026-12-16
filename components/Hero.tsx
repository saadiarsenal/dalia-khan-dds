import Link from 'next/link';
import { photos } from '@/lib/data';

export default function Hero() {
  return (
    <section className="bg-gradient-to-br from-blue-50 to-white py-20 px-4">
      <div className="container mx-auto max-w-6xl">
        <div className={`grid grid-cols-1 gap-12 items-center ${photos.headshot ? 'md:grid-cols-2' : 'max-w-3xl'}`}>
          <div>
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
              Dalia Khan, DDS
            </h1>
            <p className="text-xl text-gray-700 mb-4">
              General Dentist · Bayonne, New Jersey
            </p>
            <p className="text-gray-600 mb-8 leading-relaxed">
              Hi, I&apos;m Dalia Khan. I&apos;m a general dentist and a graduate of NYU&apos;s dental
              school, working as an associate dentist in Bayonne, New Jersey. I care about two things
              at every visit: that you&apos;re comfortable, and that you understand your options. I have
              a special interest in advanced dental procedures and orthodontics.
            </p>
            <Link
              href="/contact"
              className="inline-block bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              Get in touch
            </Link>
          </div>
          {photos.headshot && (
            <div className="relative">
              <img
                src={photos.headshot.src}
                alt={photos.headshot.alt}
                className="rounded-lg aspect-square w-full object-cover shadow-lg"
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

