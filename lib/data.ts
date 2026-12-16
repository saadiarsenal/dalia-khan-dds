export interface Service {
  id: string;
  title: string;
  description: string;
  icon?: string;
}

// Only real patient reviews belong here, each with the patient's written
// permission to publish it. NJ advertising rules (N.J.A.C. 13:30-6.2) treat a
// made-up or unattributable testimonial as misleading. While this list is
// empty, the Testimonials page drops out of the menu, footer and sitemap.
export interface Testimonial {
  id: string;
  name: string; // as the patient agreed to be named, e.g. "Maria G."
  text: string; // the patient's words, unedited
  source: string; // where it came from, e.g. "Google review, March 2026"
  permissionOnFile: true; // written consent to publish is kept on file
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  year?: string;
  description?: string;
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
  year?: string;
}

export const services: Service[] = [
  {
    id: "general-dentistry",
    title: "General Dentistry",
    description: "Checkups, cleanings and fillings that keep your teeth and gums healthy, and catch small problems before they become big ones.",
  },
  {
    id: "orthodontics",
    title: "Orthodontics",
    description: "Straightening teeth and correcting your bite, one of my main areas of interest. I'll talk you through the options that fit your teeth and your goals.",
  },
  {
    id: "dental-implants",
    title: "Dental Implants",
    description: "Replacing missing teeth with implant-supported restorations, so you can eat, speak and smile with confidence again.",
  },
];

export const testimonials: Testimonial[] = [];

// Google Maps listing for the practice where Dr. Khan works (Bayonne Dental
// Associates). Its reviews cover every dentist there, so the site links to it
// rather than quoting from it. Set to null to remove the button.
export const googleReviewsUrl: string | null = "https://maps.google.com/?cid=13674834832148845850";

export const education: Education[] = [
  {
    id: "nyu-dental",
    institution: "NYU Dental School",
    degree: "Doctor of Dental Surgery (DDS)",
    description: "Graduate of NYU Dental School with a focus on advanced dental procedures and orthodontics.",
  },
];

export const certifications: Certification[] = [
  {
    id: "dds",
    name: "Doctor of Dental Surgery",
    issuer: "NYU Dental School",
  },
];

export const aboutContent = {
  title: "About Dalia Khan, DDS",
  subtitle: "A general dentist who takes the time to explain",
  description: "I'm Dalia Khan, a general dentist and a graduate of NYU's dental school. I work as an associate dentist in Bayonne, New Jersey. My goal at every visit is simple: that you understand what's going on in your mouth, know your options, and feel comfortable in the chair. I'm especially interested in advanced dental procedures and orthodontics.",
  location: "Bayonne, New Jersey",
  role: "Associate General Dentist",
  // New Jersey rules (N.J.A.C. 13:30-6.2) bar a general dentist without a
  // specialty permit from saying "specialist" or "specializing", so these are
  // listed as areas of interest, not specialties.
  areasOfInterest: ["Advanced Dental Procedures", "Orthodontics"],
};

export const benefits = [
  {
    id: "compassionate-care",
    title: "Compassionate Care",
    description: "Dental visits make a lot of people nervous. I go at your pace, tell you what I'm doing before I do it, and stop whenever you need a break.",
  },
  {
    id: "clear-explanations",
    title: "Clear Explanations",
    description: "Before any treatment, I explain what I see, what I recommend and why, and what your alternatives are, so the decision is yours and you can make it with confidence.",
  },
  {
    id: "personalized-approach",
    title: "Personalized Approach",
    description: "No two patients have the same teeth, history or goals. I build each treatment plan around yours, not around a template.",
  },
];

// Phone, email, street address and hours are intentionally not published yet.
// The contact form is the only way to get in touch for now.
export const contactInfo = {
  location: "Bayonne, New Jersey",
};

export interface Photo {
  src: string;
  alt: string;
  category?: string;
}

// Dr. Khan's own photos. Put the files in public/images/ and list them here,
// for example { src: "/images/headshot.jpg", alt: "Dr. Dalia Khan" }.
// While these are empty, the site hides the photo slots and the Gallery page.
export const photos: { headshot: Photo | null; gallery: Photo[] } = {
  headshot: null,
  gallery: [],
};
