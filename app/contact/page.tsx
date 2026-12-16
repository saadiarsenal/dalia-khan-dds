import ContactForm from '@/components/ContactForm';
import { contactInfo } from '@/lib/data';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta({
  path: '/contact/',
  title: 'Contact',
  description:
    "Send Dalia Khan, DDS, a message about an appointment or a question. General dentist in Bayonne, New Jersey.",
});


export default function Contact() {
  return (
    <div className="py-16 px-4">
      <div className="container mx-auto max-w-6xl">
        {/* Header Section */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Contact
          </h1>
          <p className="text-2xl text-gray-600">
            Questions, or ready to book a visit? Send me a message.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Contact Form */}
          <div data-scroll-anchor className="scroll-mt-24">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Send a Message
            </h2>
            <ContactForm />
          </div>

          {/* Location */}
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Location
            </h2>
            <p className="text-gray-700 text-lg mb-6">{contactInfo.location}</p>
            <p className="text-gray-700 leading-relaxed">
              The quickest way to reach me is the form on this page. It goes to the office where
              I see patients, and you&apos;ll get a reply by email.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

