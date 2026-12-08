'use client';

import React, { useState } from 'react';
import { sounds } from '@/lib/audio';
import {
  PhoneCall,
  Mail,
  MapPin,
  Clock,
  Sparkles,
  Send,
  Search,
  Package,
  CheckCircle2,
  HelpCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export default function ContactPage() {
  const [orderId, setOrderId] = useState('LUMINA-2026');
  const [trackedOrder, setTrackedOrder] = useState<any>(null);
  const [formSent, setFormSent] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    sounds.playChime();
    setTrackedOrder({
      id: orderId || 'LUMINA-2026',
      product: 'Royal Champagne 3D Floating Frame (Portrait 12"x16")',
      destination: 'Bengaluru, Karnataka',
      estDelivery: 'Within 48 Hours via Air Express',
      step: 3,
    });
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    sounds.playChime();
    setFormSent(true);
    setTimeout(() => setFormSent(false), 5000);
  };

  const faqs = [
    {
      q: 'What type of photographs can I upload for my 3D frame?',
      a: 'You can upload any JPG, PNG, or WebP photo directly from your smartphone, camera, or computer. Our WebGL engine automatically optimizes the aspect ratio, resolution, and applies realistic optical glass reflection depth.',
    },
    {
      q: 'How fast is Pan-India air shipping?',
      a: 'Orders are mastercrafted and inspected within 24–48 hours at our atelier. Once dispatched via our insured air courier partners (BlueDart / Delhivery Air), delivery takes 2–3 business days across all metro and tier-1/2 cities.',
    },
    {
      q: 'What is your 100% Break-Proof Guarantee?',
      a: 'We use 5-layer shockproof EVA foam packaging. In the rare event that your shipment incurs transit damage, simply take a photo and WhatsApp our concierge — we will handcraft and dispatch an immediate free replacement within 24 hours.',
    },
    {
      q: 'Does each gift box come with complimentary gift wrapping?',
      a: 'Yes! Every creation from LUMINA 3D is shipped in our signature champagne presentation box with gold satin ribbon and an optional custom message wax seal.',
    },
  ];

  return (
    <div className="contact-page-wrapper">
      {/* Hero Header */}
      <section className="contact-hero-header">
        <div className="section-header-centered">
          <div className="hero-tag-pill" style={{ margin: '0 auto 12px' }}>
            <PhoneCall className="w-3.5 h-3.5 text-amber-500" />
            <span>Dedicated Atelier Concierge</span>
          </div>
          <h1 className="section-title-luxury">Support, Inquiries & Live Tracking</h1>
          <p className="section-subtitle-luxury">
            Have questions about a bespoke creation or want to track an active order? Our client concierge is here for you.
          </p>
        </div>
      </section>

      {/* 1. Interactive Real-Time Order Tracking Tool */}
      <section className="order-tracker-section">
        <div className="tracker-card-luxury">
          <div className="tracker-header">
            <Package className="w-6 h-6 text-amber-600 mr-2" />
            <div>
              <h3>Track Your 3D Creation in Real Time</h3>
              <p>Enter your Order ID (found on your order confirmation) to view live atelier crafting and courier milestones.</p>
            </div>
          </div>

          <form onSubmit={handleTrack} className="tracker-search-form">
            <input
              type="text"
              placeholder="e.g. LUMINA-2026 or LUMINA-8492"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              className="tracker-input"
            />
            <button type="submit" className="btn-luxury-primary">
              <Search className="w-4 h-4 mr-1" />
              <span>Track Order</span>
            </button>
          </form>

          {/* Stepper Visualization */}
          {trackedOrder && (
            <div className="tracker-result-box">
              <div className="tracker-meta-row">
                <div>
                  <span className="tracker-meta-label">Order Number</span>
                  <div className="tracker-meta-val">{trackedOrder.id}</div>
                </div>
                <div>
                  <span className="tracker-meta-label">Creation</span>
                  <div className="tracker-meta-val">{trackedOrder.product}</div>
                </div>
                <div>
                  <span className="tracker-meta-label">Est. Delivery</span>
                  <div className="tracker-meta-val text-emerald-600">{trackedOrder.estDelivery}</div>
                </div>
              </div>

              {/* Step Progress */}
              <div className="tracker-steps-row">
                <div className="step-item completed">
                  <div className="step-circle">✓</div>
                  <span className="step-label">Order Confirmed</span>
                </div>

                <div className="step-line completed" />

                <div className="step-item completed">
                  <div className="step-circle">✓</div>
                  <span className="step-label">3D Proof Approved</span>
                </div>

                <div className="step-line completed" />

                <div className="step-item active">
                  <div className="step-circle">3</div>
                  <span className="step-label">Laser Moulding & Gold Leafing</span>
                </div>

                <div className="step-line" />

                <div className="step-item">
                  <div className="step-circle">4</div>
                  <span className="step-label">Air Courier Dispatch</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. Contact Form & Concierge Details Grid */}
      <section className="contact-details-section">
        <div className="contact-grid">
          {/* Left: Contact Info */}
          <div className="contact-info-col">
            <h2>Connect With Our Atelier Team</h2>
            <p>
              Whether you need guidance on uploading high-res family photographs or want customized corporate hampers for your executive team, our master concierges respond within minutes.
            </p>

            <div className="contact-points-list">
              <div className="contact-point-item">
                <Mail className="w-5 h-5 text-amber-600 mr-3" />
                <div>
                  <strong>Email Concierge:</strong>
                  <p>atelier@lumina3d.in (Replies within 1 hour)</p>
                </div>
              </div>

              <div className="contact-point-item">
                <PhoneCall className="w-5 h-5 text-amber-600 mr-3" />
                <div>
                  <strong>Direct WhatsApp Concierge:</strong>
                  <p>+91 (080) 4920-3388 (Mon–Sun, 9 AM – 9 PM IST)</p>
                </div>
              </div>

              <div className="contact-point-item">
                <MapPin className="w-5 h-5 text-amber-600 mr-3" />
                <div>
                  <strong>Atelier Studios & Gallery:</strong>
                  <p>LUMINA Atelier Building, Indiranagar, Bengaluru, KA 560038</p>
                </div>
              </div>

              <div className="contact-point-item">
                <Clock className="w-5 h-5 text-amber-600 mr-3" />
                <div>
                  <strong>Master Crafting Hours:</strong>
                  <p>Monday through Saturday: 9:00 AM – 8:00 PM</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Message Form */}
          <div className="contact-form-card">
            <h3>Send a Private Message</h3>
            <p>Our client advisor will get back to you with custom renders or answers promptly.</p>

            {formSent ? (
              <div className="form-success-alert">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                <h4>Message Received at the Atelier!</h4>
                <p>Thank you for reaching out. A senior client advisor has received your message and will reply shortly.</p>
              </div>
            ) : (
              <form onSubmit={handleSendMessage} className="contact-form-inner">
                <div className="form-group-row">
                  <div className="form-group">
                    <label>Your Full Name</label>
                    <input type="text" required placeholder="Sneha Roy" className="form-input-luxury" />
                  </div>
                  <div className="form-group">
                    <label>Email Address</label>
                    <input type="email" required placeholder="sneha@example.com" className="form-input-luxury" />
                  </div>
                </div>

                <div className="form-group">
                  <label>Subject / Topic</label>
                  <select className="form-input-luxury">
                    <option>Custom 3D Photo Frame Inquiry</option>
                    <option>Mystery Gift Box & Bulk Gifting</option>
                    <option>Existing Order Support</option>
                    <option>Corporate Partnership</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Your Message / Requirements</label>
                  <textarea rows={4} required placeholder="Tell us how we can help create your living memory..." className="form-input-luxury" />
                </div>

                <button type="submit" className="btn-luxury-primary full-width">
                  <Send className="w-4 h-4 mr-2" />
                  <span>Transmit to Atelier Concierge</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* 3. Frequently Asked Questions Accordion */}
      <section className="faq-section-luxury">
        <div className="section-header-centered">
          <div className="hero-tag-pill" style={{ margin: '0 auto 12px' }}>
            <HelpCircle className="w-3.5 h-3.5 text-amber-500" />
            <span>Common Queries</span>
          </div>
          <h2 className="section-title-luxury">Frequently Asked Questions</h2>
          <p className="section-subtitle-luxury">
            Everything you need to know about our living 3D frames, custom orders, and pan-India delivery.
          </p>
        </div>

        <div className="faq-accordion-container">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx} className="faq-item-card">
                <button
                  className="faq-question-btn"
                  onClick={() => {
                    sounds.playPop(480);
                    setOpenFaq(isOpen ? null : idx);
                  }}
                >
                  <span>{faq.q}</span>
                  {isOpen ? <ChevronUp className="w-5 h-5 text-amber-600" /> : <ChevronDown className="w-5 h-5 text-stone-400" />}
                </button>
                {isOpen && (
                  <div className="faq-answer-content">
                    <p>{faq.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
