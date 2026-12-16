import Link from 'next/link';
import { contactInfo } from '@/lib/data';
import { hasTestimonials } from '@/lib/site';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-white px-4">
      <div className="container mx-auto max-w-6xl py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* About Section */}
          <div>
            <h3 className="text-xl font-bold mb-4">Dalia Khan, DDS</h3>
            <p className="text-gray-300 mb-4">
              General Dentist in Bayonne, New Jersey
            </p>
            <p className="text-gray-400 text-sm">
              Clear explanations, gentle care, and a treatment plan built around you.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-xl font-bold mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/about" className="text-gray-300 hover:text-white transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link href="/services" className="text-gray-300 hover:text-white transition-colors">
                  Services
                </Link>
              </li>
              <li>
                <Link href="/education" className="text-gray-300 hover:text-white transition-colors">
                  Education
                </Link>
              </li>
              {hasTestimonials && (
                <li>
                  <Link href="/testimonials" className="text-gray-300 hover:text-white transition-colors">
                    Testimonials
                  </Link>
                </li>
              )}
              <li>
                <Link href="/contact" className="text-gray-300 hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Information */}
          <div>
            <h3 className="text-xl font-bold mb-4">Contact</h3>
            <div className="space-y-2 text-gray-300">
              <p>{contactInfo.location}</p>
              <p>
                <Link href="/contact" className="hover:text-white transition-colors underline">
                  Send a message
                </Link>
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400 text-sm">
          <p>&copy; {new Date().getFullYear()} by Dalia Khan, DDS. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

