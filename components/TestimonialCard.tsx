import { Testimonial } from '@/lib/data';

interface TestimonialCardProps {
  testimonial: Testimonial;
}

export default function TestimonialCard({ testimonial }: TestimonialCardProps) {
  return (
    <figure className="bg-white rounded-lg shadow-md p-6 h-full">
      <blockquote className="text-gray-700 leading-relaxed mb-4 italic">
        &ldquo;{testimonial.text}&rdquo;
      </blockquote>
      <figcaption>
        <span className="block text-gray-900 font-semibold">— {testimonial.name}</span>
        <span className="block text-gray-500 text-sm mt-1">{testimonial.source}</span>
      </figcaption>
    </figure>
  );
}
