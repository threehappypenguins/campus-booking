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
          className="p-2 -ml-2 hover:bg-gray-100 rounded-lg transition-colors"
          aria-label="Back to settings"
        >
          <ArrowLeft size={24} className="text-gray-600" />
        </button>
        <h1 className="text-xl font-semibold text-color-text">
          Help Center
        </h1>
      </div>

      {/* Contact Form */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
          Contact Support
        </h2>

        {submitted ? (
          <div 
            role="alert"
            className="bg-green-50 border border-green-200 rounded-xl p-6 text-center"
          >
            <p className="text-green-800 font-medium">
              ✓ Your message has been sent!
            </p>
            <p className="text-sm text-green-600 mt-1">
              We'll get back to you within 24 hours.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                id="category"
                name="category"
                value={contactForm.category}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#005daa] focus:border-transparent"
              >
                <option value="general">General Question</option>
                <option value="technical">Technical Issue</option>
                <option value="bug">Report a Bug</option>
                <option value="feature">Feature Request</option>
                <option value="account">Account Issue</option>
              </select>
            </div>

            <div>
              <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-1">
                Subject <span className="text-red-500">*</span>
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
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#005daa] focus:border-transparent"
              />
            </div>

            <div>
              <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
                Message <span className="text-red-500">*</span>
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
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#005daa] focus:border-transparent resize-none"
              />
              {(contactForm.category === "bug" || contactForm.category === "technical") && (
                <p id="message-help" className="text-xs text-gray-500 mt-1">
                  {contactForm.category === "bug" && "When reporting a bug, please include steps to reproduce the issue."}
                  {contactForm.category === "technical" && "Please include any error messages you've seen."}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={!contactForm.subject || !contactForm.message}
              className="w-full px-6 py-3 rounded-xl bg-[#005daa] text-white font-medium hover:bg-[#004a8a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send Message
            </button>
          </div>
        )}
      </section>

      {/* FAQ Section */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
          Frequently Asked Questions
        </h2>

        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-200">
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
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
          Quick Links
        </h2>

        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-200">
          <QuickLink
            label="NSCC Student Services"
            url="https://www.nscc.ca/student-services/index.asp"
          />
          <QuickLink
            label="IT Help Desk"
            url="https://www.nscc.ca/it-services/index.asp"
          />
          <QuickLink
            label="Library Resources"
            url="https://library.nscc.ca"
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
        className="w-full flex items-center justify-between px-4 py-4 hover:bg-gray-50 transition-colors text-left"
      >
        <span className="text-sm font-medium text-gray-900 pr-4">
          {question}
        </span>
        {isOpen ? (
          <CaretUp size={20} className="text-gray-500 flex-shrink-0" aria-hidden="true" />
        ) : (
          <CaretDown size={20} className="text-gray-500 flex-shrink-0" aria-hidden="true" />
        )}
      </button>
      {isOpen && (
        <div id={contentId} className="px-4 pb-4 pt-0">
          <p className="text-sm text-gray-600 leading-relaxed">{answer}</p>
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
      className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors"
    >
      <span className="text-sm font-medium text-gray-900">{label}</span>
      <span className="text-gray-400">↗</span>
    </a>
  );
}

