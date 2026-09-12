'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    // Presentational submit feedback
    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitted(true);
    }, 400);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#ffffff',
        color: '#111827',
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        overflowX: 'hidden',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Background Soft Atmospheric Depth */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '65vw',
          height: '100vh',
          background:
            'radial-gradient(ellipse at 70% 20%, rgba(224, 238, 252, 0.45) 0%, rgba(240, 246, 254, 0.25) 45%, rgba(255, 255, 255, 0) 75%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Header */}
      <header
        style={{
          position: 'relative',
          zIndex: 30,
          width: '100%',
          maxWidth: '1280px',
          margin: '0 auto',
          padding: '1.75rem 2.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
        className="contact-header"
      >
        {/* Brand Wordmark with green dot */}
        <Link
          href="/"
          style={{
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'baseline',
            gap: '1px',
          }}
        >
          <span
            style={{
              fontSize: '1.45rem',
              fontWeight: 800,
              color: '#000000',
              letterSpacing: '-0.03em',
            }}
          >
            OnCampus
          </span>
          <span
            style={{
              display: 'inline-block',
              width: '7px',
              height: '7px',
              borderRadius: '50%',
              backgroundColor: '#10b981',
              marginLeft: '2px',
            }}
          />
        </Link>

        {/* Center Navigation */}
        <nav
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '2.5rem',
          }}
          className="contact-desktop-nav"
        >
          <Link
            href="/#features"
            style={{
              color: '#374151',
              fontSize: '0.9375rem',
              fontWeight: 500,
              textDecoration: 'none',
              transition: 'color 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#000000')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#374151')}
          >
            Features
          </Link>
          <Link
            href="/#how-it-works"
            style={{
              color: '#374151',
              fontSize: '0.9375rem',
              fontWeight: 500,
              textDecoration: 'none',
              transition: 'color 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#000000')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#374151')}
          >
            How it works
          </Link>
          <Link
            href="/#about"
            style={{
              color: '#374151',
              fontSize: '0.9375rem',
              fontWeight: 500,
              textDecoration: 'none',
              transition: 'color 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#000000')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#374151')}
          >
            About
          </Link>
          <Link
            href="/contact"
            style={{
              color: '#000000',
              fontSize: '0.9375rem',
              fontWeight: 600,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>Contact</span>
            <span
              style={{
                width: '5px',
                height: '5px',
                borderRadius: '50%',
                backgroundColor: '#10b981',
              }}
            />
          </Link>
        </nav>

        {/* Right Sign In Button */}
        <div>
          <Link
            href="/login"
            style={{
              backgroundColor: '#000000',
              color: '#ffffff',
              borderRadius: '9999px',
              padding: '0.625rem 1.625rem',
              fontSize: '0.9375rem',
              fontWeight: 500,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'transform 0.15s ease, background-color 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#1f2937';
              e.currentTarget.style.transform = 'translateY(-1px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#000000';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            Sign in
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main
        style={{
          position: 'relative',
          zIndex: 10,
          flex: 1,
          width: '100%',
          maxWidth: '820px',
          margin: '0 auto',
          padding: '2.5rem 2rem 6rem 2rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
        className="contact-main"
      >
        {/* Header Title & Subtitle */}
        <div
          style={{
            textAlign: 'center',
            marginBottom: '3rem',
            maxWidth: '560px',
          }}
        >
          <span
            style={{
              fontSize: '0.8125rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: '#10b981',
              display: 'inline-block',
              marginBottom: '0.75rem',
            }}
          >
            Support & Inquiries
          </span>
          <h1
            style={{
              fontSize: 'clamp(2.5rem, 4.5vw, 3.75rem)',
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: '-0.035em',
              color: '#000000',
              margin: '0 0 1.25rem 0',
            }}
          >
            Get in touch.
          </h1>
          <p
            style={{
              fontSize: '1.125rem',
              lineHeight: 1.6,
              color: '#4b5563',
              margin: '0 0 1.5rem 0',
            }}
          >
            Have a question, suggestion, or campus issue to discuss?
            <br />
            We&apos;d love to hear from you.
          </p>

          {/* Direct Email Card */}
          <div
            style={{
              display: 'inline-flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem 0.625rem',
              padding: '0.75rem 1.25rem',
              backgroundColor: '#f9fafb',
              border: '1px solid #e5e7eb',
              borderRadius: '9999px',
              fontSize: '0.9375rem',
              color: '#374151',
              maxWidth: '100%',
              boxSizing: 'border-box',
            }}
            className="contact-email-badge"
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#10b981"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect width="20" height="16" x="2" y="4" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
              <span>Email us directly at:</span>
            </div>
            <a
              href="mailto:support.oncampus@gmail.com"
              style={{
                color: '#000000',
                fontWeight: 600,
                textDecoration: 'underline',
                textUnderlineOffset: '3px',
                wordBreak: 'break-all',
              }}
            >
              support.oncampus@gmail.com
            </a>
          </div>
        </div>

        {/* Form Container */}
        <div
          style={{
            width: '100%',
            maxWidth: '560px',
            backgroundColor: '#ffffff',
            borderRadius: '1.5rem',
            border: '1px solid #f1f5f9',
            boxShadow: '0 10px 30px rgba(15, 23, 42, 0.05)',
            padding: '2.5rem',
          }}
          className="contact-form-container"
        >
          {submitted ? (
            <div
              style={{
                textAlign: 'center',
                padding: '2rem 1rem',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '1rem',
              }}
            >
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  backgroundColor: '#ecfdf5',
                  color: '#10b981',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h3
                style={{
                  fontSize: '1.35rem',
                  fontWeight: 700,
                  color: '#000000',
                  margin: 0,
                }}
              >
                Message sent successfully
              </h3>
              <p
                style={{
                  fontSize: '0.95rem',
                  color: '#4b5563',
                  lineHeight: 1.55,
                  maxWidth: '380px',
                  margin: 0,
                }}
              >
                Thank you for reaching out. Our support team will review your
                message and get back to you shortly at {formData.email || 'your email'}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setFormData({ name: '', email: '', subject: '', message: '' });
                }}
                style={{
                  marginTop: '1rem',
                  backgroundColor: '#000000',
                  color: '#ffffff',
                  borderRadius: '9999px',
                  padding: '0.625rem 1.5rem',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Name */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                <label
                  htmlFor="name"
                  style={{
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: '#1f2937',
                  }}
                >
                  Name
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  required
                  placeholder="Your name"
                  value={formData.name}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.625rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '0.9375rem',
                    color: '#111827',
                    backgroundColor: '#ffffff',
                    outline: 'none',
                    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = '#10b981';
                    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.15)';
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7eb';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
              </div>

              {/* Email */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                <label
                  htmlFor="email"
                  style={{
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: '#1f2937',
                  }}
                >
                  Email
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  required
                  placeholder="your.email@university.edu"
                  value={formData.email}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.625rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '0.9375rem',
                    color: '#111827',
                    backgroundColor: '#ffffff',
                    outline: 'none',
                    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = '#10b981';
                    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.15)';
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7eb';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
              </div>

              {/* Subject */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                <label
                  htmlFor="subject"
                  style={{
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: '#1f2937',
                  }}
                >
                  Subject
                </label>
                <input
                  type="text"
                  id="subject"
                  name="subject"
                  required
                  placeholder="How can we help?"
                  value={formData.subject}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.625rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '0.9375rem',
                    color: '#111827',
                    backgroundColor: '#ffffff',
                    outline: 'none',
                    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = '#10b981';
                    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.15)';
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7eb';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
              </div>

              {/* Message */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                <label
                  htmlFor="message"
                  style={{
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: '#1f2937',
                  }}
                >
                  Message
                </label>
                <textarea
                  id="message"
                  name="message"
                  required
                  rows={4}
                  placeholder="Describe your question, feedback, or issue..."
                  value={formData.message}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.625rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '0.9375rem',
                    color: '#111827',
                    backgroundColor: '#ffffff',
                    outline: 'none',
                    resize: 'vertical',
                    fontFamily: 'inherit',
                    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = '#10b981';
                    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.15)';
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7eb';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
              </div>

              {/* Submit Pill Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  marginTop: '0.75rem',
                  backgroundColor: '#000000',
                  color: '#ffffff',
                  borderRadius: '9999px',
                  padding: '0.875rem 2rem',
                  fontSize: '1rem',
                  fontWeight: 600,
                  border: 'none',
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.625rem',
                  boxShadow: '0 4px 14px rgba(0, 0, 0, 0.14)',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease',
                  opacity: isSubmitting ? 0.7 : 1,
                }}
                onMouseEnter={(e) => {
                  if (!isSubmitting) {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.2)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSubmitting) {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 14px rgba(0, 0, 0, 0.14)';
                  }
                }}
              >
                <span>{isSubmitting ? 'Sending...' : 'Send message'}</span>
                <span style={{ fontSize: '1.125rem', lineHeight: 1 }}>&rarr;</span>
              </button>
            </form>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          maxWidth: '1280px',
          margin: '0 auto',
          padding: '2.5rem 2.5rem 3.5rem 2.5rem',
          borderTop: '1px solid #e5e7eb',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1.5rem',
        }}
        className="contact-footer"
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '0.5rem 2px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'baseline', gap: '1px' }}>
            <span style={{ fontSize: '1.125rem', fontWeight: 800, color: '#000000', letterSpacing: '-0.03em' }}>
              OnCampus
            </span>
            <span
              style={{
                display: 'inline-block',
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                backgroundColor: '#10b981',
                marginLeft: '2px',
              }}
            />
          </div>
          <span style={{ fontSize: '0.875rem', color: '#9ca3af', marginLeft: '0.5rem' }}>
            &copy; {new Date().getFullYear()} OnCampus. All rights reserved.
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <a
            href="mailto:support.oncampus@gmail.com"
            style={{
              fontSize: '0.875rem',
              color: '#6b7280',
              textDecoration: 'none',
              transition: 'color 0.15s ease',
              wordBreak: 'break-all',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#000000')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#6b7280')}
          >
            support.oncampus@gmail.com
          </a>
        </div>
      </footer>

      {/* Breakpoint styles */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media (max-width: 900px) {
          .contact-desktop-nav {
            display: none !important;
          }
        }
        @media (max-width: 640px) {
          .contact-header {
            padding: 1.25rem 1.25rem !important;
          }
          .contact-main {
            padding: 1.5rem 1.25rem 4rem 1.25rem !important;
          }
          .contact-form-container {
            padding: 1.75rem 1.25rem !important;
          }
          .contact-footer {
            padding: 2rem 1.25rem 3rem 1.25rem !important;
          }
        }
        @media (max-width: 480px) {
          .contact-email-badge {
            display: flex !important;
            flex-direction: column !important;
            border-radius: 1.25rem !important;
            padding: 0.75rem 1rem !important;
            gap: 0.35rem !important;
          }
        }
      `,
        }}
      />
    </div>
  );
}
