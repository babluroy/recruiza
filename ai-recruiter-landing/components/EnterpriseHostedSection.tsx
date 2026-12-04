"use client";

import React, { useState } from "react";
import { AnimatedTabPanel, RevealSection } from "./MotionPrimitives";
import {
  ArrowRightIcon,
  CaretDownIcon,
  CheckCircleIcon,
  LockKeyIcon,
  ShieldCheckIcon,
} from "./PhosphorIcons";

const FORMSPREE_ENDPOINT = "https://formspree.io/f/mnpvayap";

const ENTERPRISE_HIGHLIGHTS = [
  "Dedicated single-tenant or private cloud hosting",
  "Managed updates, backups, and queue scaling",
];

const VOLUME_OPTIONS = [
  "1–20 hires / month",
  "21–100 hires / month",
  "100+ hires / month",
];

export function EnterpriseHostedSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [hiringVolume, setHiringVolume] = useState("");
  const [requirements, setRequirements] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedData, setSubmittedData] = useState<{
    name: string;
    email: string;
    company: string;
    hiringVolume: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedCompany = company.trim();
    const trimmedRequirements = requirements.trim();

    if (!trimmedName) {
      setError("Please enter your full name.");
      return;
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid work email address.");
      return;
    }

    if (!trimmedCompany) {
      setError("Please enter your company or organization name.");
      return;
    }

    if (!hiringVolume) {
      setError("Please select your estimated monthly hiring volume.");
      return;
    }

    if (!trimmedRequirements) {
      setError("Please share brief details on your hosting or onboarding requirements.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          company: trimmedCompany,
          hiringVolume,
          requirements: trimmedRequirements,
        }),
      });

      if (!response.ok) {
        let errorMessage = "Unable to submit your inquiry right now. Please try again.";
        try {
          const data = (await response.json()) as {
            error?: string;
            errors?: Array<{ message?: string }>;
          };
          if (data.errors?.length) {
            const messages = data.errors
              .map((item) => item.message)
              .filter((msg): msg is string => Boolean(msg));
            if (messages.length > 0) {
              errorMessage = messages.join(" ");
            }
          } else if (data.error) {
            errorMessage = data.error;
          }
        } catch {
          // Fallback to generic error message if response is not JSON.
        }
        setError(errorMessage);
        return;
      }

      setSubmittedData({
        name: trimmedName,
        email: trimmedEmail,
        company: trimmedCompany,
        hiringVolume,
      });
    } catch {
      setError(
        "Network error while sending your inquiry. Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedData(null);
    setName("");
    setEmail("");
    setCompany("");
    setHiringVolume("");
    setRequirements("");
    setError(null);
  };

  return (
    <RevealSection
      id="enterprise"
      className="py-12 sm:py-16 px-4 sm:px-6 lg:px-10 scroll-mt-24"
    >
      <div className="max-w-[1400px] mx-auto rounded-2xl border border-border bg-card p-6 sm:p-10 lg:p-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left column: Enterprise Hosted Overview */}
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 caption-4 text-primary">
              <ShieldCheckIcon className="w-3.5 h-3.5" />
              <span>Enterprise Hosted</span>
            </div>

            <div className="space-y-3">
              <h2 className="heading-3 text-foreground">
                Managed enterprise hosting for your team
              </h2>
              <p className="body-6 text-muted-foreground">
                Prefer a fully managed hosted version instead of maintaining your own servers? Tell
                us about your organization and our team will prepare a dedicated enterprise
                deployment.
              </p>
            </div>

            <ul className="space-y-3 pt-1">
              {ENTERPRISE_HIGHLIGHTS.map((item) => (
                <li key={item} className="flex items-start gap-2.5 body-6 text-muted-foreground">
                  <CheckCircleIcon className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right column: Enterprise Hosted Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="rounded-xl border border-border bg-background p-6 space-y-4">
              {submitting ? (
                <div className="space-y-4" aria-busy="true" aria-label="Submitting enterprise request">
                  <div className="h-6 w-52 rounded-lg bg-muted animate-pulse" />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="h-10 rounded-lg bg-muted animate-pulse" />
                    <div className="h-10 rounded-lg bg-muted animate-pulse" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="h-10 rounded-lg bg-muted animate-pulse" />
                    <div className="h-10 rounded-lg bg-muted animate-pulse" />
                  </div>
                  <div className="h-24 w-full rounded-lg bg-muted animate-pulse" />
                  <div className="h-10 w-full rounded-lg bg-muted animate-pulse" />
                </div>
              ) : submittedData ? (
                <AnimatedTabPanel panelKey="enterprise-submitted" className="space-y-4 py-4">
                  <div className="w-10 h-10 rounded-xl border border-primary/25 bg-primary/10 text-primary flex items-center justify-center">
                    <CheckCircleIcon className="w-5 h-5" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="heading-6 text-foreground">Enterprise request received</h3>
                    <p className="body-6 text-muted-foreground">
                      Thank you, <span className="text-foreground font-medium">{submittedData.name}</span>.
                      We received your hosted deployment inquiry for{" "}
                      <span className="text-foreground font-medium">{submittedData.company}</span> (
                      {submittedData.hiringVolume}) and will reach out to{" "}
                      <span className="font-mono text-foreground">{submittedData.email}</span>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 button-sm text-foreground hover:bg-muted active:scale-[0.98] motion-weighted transition-[background-color,transform] duration-300 cursor-pointer"
                  >
                    Submit another inquiry
                  </button>
                </AnimatedTabPanel>
              ) : (
                <form
                  action={FORMSPREE_ENDPOINT}
                  method="POST"
                  onSubmit={handleSubmit}
                  noValidate
                  className="space-y-4"
                >
                  <div className="space-y-1">
                    <h3 className="title-2 text-foreground">Request hosted enterprise plan</h3>
                    <p className="caption-2 text-muted-foreground">
                      All fields below are required so we can size and provision your workspace.
                    </p>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 caption-1 text-destructive"
                    >
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="enterprise-name" className="block title-4 text-foreground">
                        Full name <span className="text-destructive">*</span>
                      </label>
                      <input
                        id="enterprise-name"
                        name="name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Jordan Patel"
                        className="w-full h-10 rounded-md border border-input bg-card px-3 py-2 body-6 text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="enterprise-email" className="block title-4 text-foreground">
                        Work email <span className="text-destructive">*</span>
                      </label>
                      <input
                        id="enterprise-email"
                        name="email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="jordan@company.com"
                        className="w-full h-10 rounded-md border border-input bg-card px-3 py-2 body-6 text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="enterprise-company" className="block title-4 text-foreground">
                        Company / Organization <span className="text-destructive">*</span>
                      </label>
                      <input
                        id="enterprise-company"
                        name="company"
                        type="text"
                        required
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Northstar Systems"
                        className="w-full h-10 rounded-md border border-input bg-card px-3 py-2 body-6 text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="enterprise-volume" className="block title-4 text-foreground">
                        Hiring volume <span className="text-destructive">*</span>
                      </label>
                      <div className="relative">
                        <select
                          id="enterprise-volume"
                          name="hiringVolume"
                          required
                          value={hiringVolume}
                          onChange={(e) => setHiringVolume(e.target.value)}
                          className={`w-full h-10 appearance-none rounded-md border border-input bg-card pl-3 pr-9 py-2 body-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer ${hiringVolume ? "text-foreground" : "text-muted-foreground"
                            }`}
                        >
                          <option value="" disabled>
                            Select monthly hires
                          </option>
                          {VOLUME_OPTIONS.map((option) => (
                            <option key={option} value={option} className="text-foreground">
                              {option}
                            </option>
                          ))}
                        </select>
                        <CaretDownIcon className="w-4 h-4 text-muted-foreground pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="enterprise-requirements"
                      className="block title-4 text-foreground"
                    >
                      Deployment &amp; integration requirements{" "}
                      <span className="text-destructive">*</span>
                    </label>
                    <textarea
                      id="enterprise-requirements"
                      name="requirements"
                      required
                      rows={3}
                      value={requirements}
                      onChange={(e) => setRequirements(e.target.value)}
                      placeholder="Preferred region, number of workspaces/interviewers, SSO or calendar integration needs..."
                      className="w-full rounded-md border border-input bg-card px-3 py-2 body-6 text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-y"
                    />
                  </div>

                  <div className="pt-1 space-y-3">
                    <button
                      type="submit"
                      className="group w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-4 py-2.5 button-md hover:opacity-95 hover:-translate-y-0.5 active:scale-[0.98] motion-weighted transition-[opacity,transform] duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                    >
                      <span>Request enterprise hosting</span>
                      <ArrowRightIcon className="w-4 h-4 motion-weighted transition-transform duration-300 group-hover:translate-x-0.5" />
                    </button>

                    <div className="flex items-center justify-center gap-2 caption-5 text-muted-foreground">
                      <LockKeyIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>Your details stay private · Dedicated onboarding support</span>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </RevealSection>
  );
}
