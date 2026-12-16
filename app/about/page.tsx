import { aboutContent, benefits, photos } from '@/lib/data';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta({
  path: '/about/',
  title: 'About Dr. Dalia Khan',
  description:
    "Dalia Khan, DDS, is a general dentist in Bayonne, New Jersey, and an NYU dental school graduate, with a special interest in advanced dental procedures and orthodontics.",
});


export default function About() {
  return (
    <div className="py-16 px-4">
      <div className="container mx-auto max-w-6xl">
        {/* Header Section */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            {aboutContent.title}
          </h1>
          <p className="text-2xl text-gray-600 mb-8">
            {aboutContent.subtitle}
          </p>
        </div>

        {/* Main Content */}
        <div className={`grid grid-cols-1 gap-12 mb-16 ${photos.headshot ? 'md:grid-cols-2' : 'max-w-3xl mx-auto'}`}>
          <div>
            <p className="text-gray-700 text-lg leading-relaxed mb-6">
              {aboutContent.description}
            </p>
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Location</h3>
                <p className="text-gray-600">{aboutContent.location}</p>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Role</h3>
                <p className="text-gray-600">{aboutContent.role}</p>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Areas of Interest</h3>
                <ul className="list-disc list-inside text-gray-600 space-y-1">
                  {aboutContent.areasOfInterest.map((area, index) => (
                    <li key={index}>{area}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          {photos.headshot && (
            <div className="relative">
              <img
                src={photos.headshot.src}
                alt={photos.headshot.alt}
                className="rounded-lg aspect-square w-full object-cover shadow-md"
              />
            </div>
          )}
        </div>

        {/* Benefits Section */}
        <div className="bg-gray-50 rounded-lg p-8 mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
            My Approach
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {benefits.map((benefit) => (
              <div key={benefit.id}>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{benefit.title}</h3>
                <p className="text-gray-700 leading-relaxed">{benefit.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Additional Content */}
        <div className="prose max-w-none">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">
            Why I Do This
          </h2>
          <p className="text-gray-700 text-lg leading-relaxed mb-4">
            Good dentistry is as much about listening as it is about technique. I want you to leave
            every appointment knowing what was done, why, and what comes next.
          </p>
          <p className="text-gray-700 text-lg leading-relaxed">
            The best part of my work is seeing patients over the years: catching problems early,
            keeping treatment simple, and earning the kind of trust that makes the next visit easier.
          </p>
        </div>
      </div>
    </div>
  );
}

