import GalleryGrid from '@/components/GalleryGrid';
import { photos } from '@/lib/data';


export default function Gallery() {
  return (
    <div className="py-16 px-4">
      <div className="container mx-auto max-w-6xl">
        {/* Header Section */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Gallery
          </h1>
          <p className="text-2xl text-gray-600">
            Our Office and Professional Photos
          </p>
        </div>

        {/* Gallery Grid */}
        {photos.gallery.length > 0 ? (
          <GalleryGrid images={photos.gallery} />
        ) : (
          <p className="text-center text-gray-600 text-lg">Photos coming soon.</p>
        )}

        {/* Additional Information */}
        <div className="mt-16 bg-gray-50 rounded-lg p-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Visit Our Office
          </h2>
          <p className="text-gray-700 leading-relaxed max-w-3xl mx-auto">
            Our modern, welcoming office is designed with your comfort in mind. We use advanced 
            technology and maintain a clean, professional environment to ensure the best possible 
            experience for our patients.
          </p>
        </div>
      </div>
    </div>
  );
}

