import CustomCursor from './CustomCursor'
import Navbar from './Navbar'
import Footer from './Footer'
import BackToTop from './BackToTop'

interface InfoPageProps {
  title: string
  content: { heading: string; body: string }[]
}

export default function InfoPage({ title, content }: InfoPageProps) {
  return (
    <>
      <CustomCursor />
      <Navbar />
      <div className="auth-page page-enter" style={{ paddingTop: 100 }}>
        <div className="auth-page-bg" />
        <div className="auth-page-card" style={{ maxWidth: 640, width: '90%' }}>
          <h1 className="auth-page-title" style={{ marginBottom: 24 }}>{title}</h1>
          <div className="auth-form">
            {content.map((section, i) => (
              <div key={i} className="auth-field">
                <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 700, color: 'var(--g900)', marginBottom: 8 }}>{section.heading}</h3>
                <p style={{ fontSize: 14, lineHeight: 1.8, color: 'rgba(44,26,14,.7)', whiteSpace: 'pre-line' }}>{section.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <Footer />
      <BackToTop />
    </>
  )
}

export const PAGE_CONTENT: Record<string, { title: string; content: { heading: string; body: string }[] }> = {
  sustainability: {
    title: 'Sustainability',
    content: [
      {
        heading: 'Our Commitment',
        body: 'At Bloom & Roots, sustainability is at the heart of everything we do. We believe that a deeper connection with nature starts with respecting the planet that nurtures us.',
      },
      {
        heading: 'Eco-Friendly Practices',
        body: '• All our pots are made from biodegradable or recycled materials\n• We use peat-free, organic soil mixes\n• Our packaging is 100% plastic-free — kraft paper, jute twine, and compostable wraps\n• We compost all green waste from our nursery',
      },
      {
        heading: 'Local First',
        body: 'We source over 90% of our plants from local Nepali growers, reducing carbon footprint and supporting the local economy. Our bouquets use seasonal, locally-grown flowers whenever possible.',
      },
      {
        heading: 'Plant a Tree Initiative',
        body: 'For every order placed, we plant a native tree in partnership with community forestry groups across Nepal. To date, we have planted over 5,000 saplings in the Kathmandu Valley and beyond.',
      },
      {
        heading: 'Join Us',
        body: 'Bring your old pots back to our nursery for a discount on your next purchase. Every small step toward a greener future counts — and we\'re happy to take it with you.',
      },
    ],
  },
  careers: {
    title: 'Careers',
    content: [
      {
        heading: 'Grow With Us',
        body: 'Bloom & Roots is always looking for passionate plant lovers to join our team. We offer a nurturing work environment where you can learn, grow, and share your love for botanicals.',
      },
      {
        heading: 'Current Openings',
        body: '• Nursery Specialist — Full-time, Kathmandu\n• Floral Designer — Part-time, Kathmandu\n• Delivery Partner — Contract, Kathmandu Valley\n• Workshop Facilitator — Freelance',
      },
      {
        heading: 'Why Work With Us',
        body: '• Competitive salary and benefits\n• Hands-on training in plant care and floral design\n• Employee discount on all products\n• Flexible working hours where possible\n• A team that shares your passion for greenery',
      },
      {
        heading: 'Apply',
        body: 'Send your resume and a brief note about why you love plants to careers@bloomroots.com.np. We look forward to hearing from you!',
      },
    ],
  },
  contact: {
    title: 'Contact Us',
    content: [
      {
        heading: 'Get In Touch',
        body: 'We\'d love to hear from you! Whether you have a question about plant care, want to place a custom order, or just want to say hello — reach out anytime.',
      },
      {
        heading: 'Visit Our Nursery',
        body: 'Bloom & Roots Nursery\nBaluwatar, Kathmandu 44600\nNepal\n\nOpen: 9:00 AM — 6:00 PM (Mon–Sat)\nClosed on Sundays and public holidays',
      },
      {
        heading: 'Contact Details',
        body: 'Phone: +977 1 4XXXXXX\nEmail: hello@bloomroots.com.np\nInstagram: @bloomroots.np',
      },
      {
        heading: 'Wholesale Inquiries',
        body: 'For bulk orders, corporate gifting, or event partnerships, please email us at wholesale@bloomroots.com.np with your requirements and we\'ll get back to you within 48 hours.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    content: [
      {
        heading: 'Information We Collect',
        body: 'We collect information you provide directly: name, email address, phone number, shipping address, and payment details. We also automatically collect browsing data (pages viewed, time spent) to improve your experience.',
      },
      {
        heading: 'How We Use Your Information',
        body: '• To process and deliver your orders\n• To send order confirmations and updates\n• To respond to your inquiries\n• To improve our website and services\n• To send occasional promotional offers (only with your consent)',
      },
      {
        heading: 'Data Protection',
        body: 'Your personal information is stored securely and never sold to third parties. We use industry-standard encryption for payment processing. You may request deletion of your data at any time by contacting us.',
      },
      {
        heading: 'Cookies',
        body: 'We use essential cookies for cart functionality and analytics cookies to understand how visitors use our site. You can disable cookies in your browser settings, though this may affect site functionality.',
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    content: [
      {
        heading: 'General',
        body: 'By using the Bloom & Roots website, you agree to these terms. If you do not agree, please refrain from using our services. We reserve the right to update these terms at any time.',
      },
      {
        heading: 'Orders & Payment',
        body: 'All prices are listed in NPR and include applicable taxes. Payment must be completed before order processing. We accept Cash on Delivery (COD) and Khalti online payments.',
      },
      {
        heading: 'Shipping & Delivery',
        body: 'We deliver within the Kathmandu Valley. Standard delivery takes 1–3 business days. Same-day delivery is available for bouquets ordered before 2 PM. Delivery times are estimates and not guaranteed.',
      },
      {
        heading: 'Returns & Refunds',
        body: 'Plants are living products and may vary from their photos. If your plant arrives damaged, contact us within 24 hours with photos for a replacement or refund. Bouquets are non-returnable due to their perishable nature.',
      },
      {
        heading: 'Account Responsibility',
        body: 'You are responsible for maintaining the confidentiality of your account credentials and for all activities under your account. Notify us immediately of any unauthorized use.',
      },
    ],
  },
  shipping: {
    title: 'Shipping Policy',
    content: [
      {
        heading: 'Delivery Areas',
        body: 'We currently deliver across the Kathmandu Valley, including: Kathmandu, Lalitpur, Bhaktapur, and surrounding areas. We are working to expand to other cities soon.',
      },
      {
        heading: 'Delivery Charges',
        body: '• Free delivery on orders over NPR 2,000\n• Standard delivery: NPR 150 within ring road\n• Standard delivery: NPR 250 outside ring road\n• Same-day delivery: NPR 300 (order before 2 PM)',
      },
      {
        heading: 'Delivery Times',
        body: '• Standard: 1–3 business days\n• Same-day: within 4 hours of order (bouquets only)\n• Subscription boxes: delivered on the 1st of each month\n\nDelivery hours: 9 AM — 6 PM, Monday to Saturday',
      },
      {
        heading: 'Plant Care During Transit',
        body: 'All plants are carefully packed with moisture-retaining wrap and protective layering to ensure they arrive healthy. We recommend unpacking and watering your plant within 2 hours of delivery.',
      },
      {
        heading: 'International Shipping',
        body: 'We do not currently offer international shipping. All orders are delivered within Nepal.',
      },
    ],
  },
}