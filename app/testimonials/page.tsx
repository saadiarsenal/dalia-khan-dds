import { testimonials, googleReviewsUrl } from '@/lib/data';
import TestimonialCard from '@/components/TestimonialCard';
import Link from 'next/link';
import { pageMeta, hasTestimonials } from '@/lib/site';

export const metadata = pageMeta({
  path: '/testimonials/',
  title: 'Patient Reviews',
  description:
    "What patients say about Dalia Khan, DDS, a general dentist in Bayonne, New Jersey, and the practice where she works.",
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
            Don&apos;t just take my word for it
          </p>
        </div>

        {/* Hand-picked quotes, only with the patient's permission: see lib/data.ts */}
        {testimonials.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
            {testimonials.map((testimonial) => (
              <TestimonialCard key={testimonial.id} testimonial={testimonial} />
            ))}
          </div>
        )}

        {googleReviewsUrl && (
          <div className="max-w-3xl mx-auto text-center mb-16">
            <p className="text-gray-700 text-lg leading-relaxed mb-8">
              I&apos;d rather you hear about my work from the people I&apos;ve treated. Patients
              review the practice where I work, Bayonne Dental Associates, on Google. Those reviews
              cover all of the dentists there, and they&apos;re always up to date.
            </p>
            <a
              href={googleReviewsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              Hear it from other people
              <span className="sr-only"> (Google reviews, opens in a new tab)</span>
            </a>
          </div>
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
