import { testimonials } from '@/lib/data';
import TestimonialCard from '@/components/TestimonialCard';
import Link from 'next/link';
import { pageMeta, hasTestimonials } from '@/lib/site';

export const metadata = pageMeta({
  path: '/testimonials/',
  title: 'Patient Reviews',
  description:
    "Reviews from patients of Dalia Khan, DDS, a general dentist in Bayonne, New Jersey.",
  index: hasTestimonials,
});


export default function Testimonials() {
  return (
    <div className="py-16 px-4">
      <div className="container mx-auto max-w-6xl">
        {/* Header Section */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Patient Reviews
          </h1>
          <p className="text-2xl text-gray-600">
            In my patients&apos; own words, shared with their permission
          </p>
        </div>

        {/* Only real reviews, with the patient's permission: see lib/data.ts */}
        {hasTestimonials ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
            {testimonials.map((testimonial) => (
              <TestimonialCard key={testimonial.id} testimonial={testimonial} />
            ))}
          </div>
        ) : (
          <p className="text-center text-gray-600 text-lg mb-16">
            I haven&apos;t posted any patient reviews here yet.
          </p>
        )}

        {/* Additional Information */}
        <div className="bg-blue-50 rounded-lg p-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Your Experience Matters
          </h2>
          <p className="text-gray-700 leading-relaxed max-w-3xl mx-auto">
            If you&apos;ve seen me and have feedback, good or bad, I&apos;d like to hear it.{' '}
            <Link href="/contact" className="text-blue-600 font-semibold hover:text-blue-700">
              Send me a message
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}

