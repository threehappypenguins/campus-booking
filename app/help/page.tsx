"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, CaretDown, CaretUp } from "phosphor-react";

export default function HelpCenterPage() {
  const router = useRouter();
  const [contactForm, setContactForm] = useState({
    subject: "",
    category: "general",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setContactForm({
      ...contactForm,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = () => {
    console.log("Submitting help request:", contactForm);
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setContactForm({ subject: "", category: "general", message: "" });
    }, 3000);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-6">
      {/* Header with Back Button */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.push("/settings")}
          className="p-2 -ml-2 rounded-lg transition-colors"
          style={{
            color: 'var(--color-text-muted)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--color-bg-muted)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
          }}
          aria-label="Back to settings"
        >
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-xl font-semibold" style={{ color: 'var(--color-text)' }}>
          Help Center
        </h1>
      </div>

      {/* Contact Form */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
          Contact Support
        </h2>

        {submitted ? (
          <div 
            role="alert"
            className="border rounded-xl p-6 text-center"
            style={{
              backgroundColor: 'rgba(34, 197, 94, 0.1)',
              borderColor: 'var(--color-success)',
            }}
          >
            <p className="font-medium" style={{ color: 'var(--color-success)' }}>
              ✓ Your message has been sent!
            </p>
            <p className="text-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>
              We'll get back to you within 24 hours.
            </p>
          </div>
        ) : (
          <div 
            className="rounded-xl border p-6 space-y-4"
            style={{
              backgroundColor: 'var(--color-surface)',
              borderColor: 'var(--color-border)',
            }}
          >
            <div>
              <label htmlFor="category" className="block text-sm font-medium mb-1" style={{ color: 'var(--color-text)' }}>
                Category
              </label>
              <select
                id="category"
                name="category"
                value={contactForm.category}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border focus:outline-none focus:ring-2"
                style={{
                  backgroundColor: 'var(--color-bg-muted)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text)',
                  '--tw-ring-color': 'var(--color-primary)',
                } as React.CSSProperties}
              >
                <option value="general">General Question</option>
                <option value="technical">Technical Issue</option>
                <option value="bug">Report a Bug</option>
                <option value="feature">Feature Request</option>
                <option value="account">Account Issue</option>
              </select>
            </div>

            <div>
              <label htmlFor="subject" className="block text-sm font-medium mb-1" style={{ color: 'var(--color-text)' }}>
                Subject <span style={{ color: 'var(--color-error)' }}>*</span>
              </label>
              <input
                id="subject"
                type="text"
                name="subject"
                value={contactForm.subject}
                onChange={handleChange}
                placeholder="Brief description of your issue"
                required
                aria-required="true"
                className="w-full px-4 py-2.5 rounded-lg border focus:outline-none focus:ring-2"
                style={{
                  backgroundColor: 'var(--color-bg-muted)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text)',
                  '--tw-ring-color': 'var(--color-primary)',
                } as React.CSSProperties}
              />
            </div>

            <div>
              <label htmlFor="message" className="block text-sm font-medium mb-1" style={{ color: 'var(--color-text)' }}>
                Message <span style={{ color: 'var(--color-error)' }}>*</span>
              </label>
              <textarea
                id="message"
                name="message"
                value={contactForm.message}
                onChange={handleChange}
                placeholder="Please provide as much detail as possible..."
                rows={6}
                required
                aria-required="true"
                aria-describedby={contactForm.category === "bug" || contactForm.category === "technical" ? "message-help" : undefined}
                className="w-full px-4 py-2.5 rounded-lg border focus:outline-none focus:ring-2 resize-none"
                style={{
                  backgroundColor: 'var(--color-bg-muted)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text)',
                  '--tw-ring-color': 'var(--color-primary)',
                } as React.CSSProperties}
              />
              {(contactForm.category === "bug" || contactForm.category === "technical") && (
                <p id="message-help" className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
                  {contactForm.category === "bug" && "When reporting a bug, please include steps to reproduce the issue."}
                  {contactForm.category === "technical" && "Please include any error messages you've seen."}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={!contactForm.subject || !contactForm.message}
              className="w-full px-6 py-3 rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: 'white',
              }}
              onMouseEnter={(e) => {
                if (!e.currentTarget.disabled) {
                  e.currentTarget.style.backgroundColor = 'var(--color-primary-dark)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--color-primary)';
              }}
            >
              Send Message
            </button>
          </div>
        )}
      </section>

      {/* FAQ Section */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
          Frequently Asked Questions
        </h2>

        <div 
          className="rounded-xl border divide-y"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
            '--tw-divide-opacity': '1',
          } as React.CSSProperties & Record<string, string>}
        >
          <FAQItem
            question="How do I reset my password?"
            answer="You can reset your password from the Profile Information page in Settings. Enter your current password, then your new password twice to confirm."
          />
          <FAQItem
            question="Do I need to be a student to use SpaceBook?"
            answer="Yes, SpaceBook is only available to NSCC students. You'll need to sign up with your NSCC student email address."
          />
          <FAQItem
            question="How do I cancel an upcoming booking?"
            answer="Go to your Bookings page, find the booking you want to cancel, and click the cancel button."
          />
          <FAQItem
            question="Can I reserve a spot for my friend?"
            answer="No, each student must make their own booking. However, you can send them the details of your booking so they can reserve a space in the same room if it's available."
          />
          <FAQItem
            question="What happens if I miss my booking?"
            answer="If you miss your booking without canceling, it may affect your ability to make future bookings. Please cancel in advance if you can't make it."
          />
          <FAQItem
            question="How do I check-in?"
            answer="When you arrive at your booked space, open SpaceBook and go to your active booking. Click the 'Check In' button to confirm your arrival."
          />
          <FAQItem
            question="Can I only book on my campus?"
            answer="Right now SpaceBook is only available at the IT Campus. When it expands, students will be able to book space at any available campus."
          />
        </div>
      </section>

      {/* Quick Links */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
          Quick Links
        </h2>

        <div 
          className="rounded-xl border divide-y"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
          }}
        >
          <QuickLink
            label="NSCC Student Services"
            url="https://www.nscc.ca/getstarted/student-supports/ask-student-services.aspx"
          />
          <QuickLink
            label="IT Help Desk"
            url="https://www.nscc.ca/student-experience/student-supports/technical-supports/help.asp"
          />
          <QuickLink
            label="Library Resources"
            url="https://www.nscc.ca/library/index.asp"
          />
        </div>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* FAQ Item Component */
/* ------------------------------------------------------------------ */

function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const contentId = `faq-${question.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;

  return (
    <div>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-controls={contentId}
        className="w-full flex items-center justify-between px-4 py-4 transition-colors text-left"
        style={{
          borderColor: 'var(--color-border)',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = 'var(--color-bg-muted)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = 'transparent';
        }}
      >
        <span className="text-sm font-medium pr-4" style={{ color: 'var(--color-text)' }}>
          {question}
        </span>
        {isOpen ? (
          <CaretUp size={20} className="flex-shrink-0" aria-hidden="true" style={{ color: 'var(--color-text-muted)' }} />
        ) : (
          <CaretDown size={20} className="flex-shrink-0" aria-hidden="true" style={{ color: 'var(--color-text-muted)' }} />
        )}
      </button>
      {isOpen && (
        <div id={contentId} className="px-4 pb-4 pt-0">
          <p className="text-sm leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>{answer}</p>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Quick Link Component */
/* ------------------------------------------------------------------ */

function QuickLink({ label, url }: { label: string; url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-between px-4 py-3 transition-colors"
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = 'var(--color-bg-muted)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = 'transparent';
      }}
    >
      <span className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>{label}</span>
      <span style={{ color: 'var(--color-text-muted)' }}>↗</span>
    </a>
  );
}

