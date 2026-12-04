import { ImageResponse } from "next/og";

export const SOCIAL_IMAGE_ALT =
  "Recruiza — AI screens candidates the moment they apply. Automated resume screening, instant job links, and interview scheduling.";

export const SOCIAL_IMAGE_SIZE = {
  width: 1200,
  height: 630,
} as const;

export const SOCIAL_IMAGE_CONTENT_TYPE = "image/png";

const FEATURE_PILLS = [
  "PDF Resume Screening",
  "Instant Job Links",
  "Auto Interview Booking",
];

const PIPELINE_STEPS = [
  {
    step: "01",
    label: "Applied via Public Link",
    status: "Done",
    accent: "#24b091",
    pillBg: "rgba(36, 176, 145, 0.14)",
    pillColor: "#5de5c7",
  },
  {
    step: "02",
    label: "AI Screened & Ranked",
    status: "92% Fit",
    accent: "#5de5c7",
    pillBg: "rgba(93, 229, 199, 0.14)",
    pillColor: "#5de5c7",
  },
  {
    step: "03",
    label: "Round 1 Auto-Booked",
    status: "Thu 11:00 AM",
    accent: "#24b091",
    pillBg: "rgba(36, 176, 145, 0.14)",
    pillColor: "#a7f3d0",
  },
];

const MATCHED_SKILLS = ["TypeScript", "React", "System Design"];

/**
 * Generates the 1200x630 PNG social preview card used for Open Graph and Twitter/X link shares.
 */
export function renderSocialCoverImage(): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundColor: "#091210",
          color: "#f3f5f4",
          padding: "54px 60px",
          justifyContent: "space-between",
          alignItems: "center",
          overflow: "hidden",
        }}
      >
        {/* Subtle ambient pine glows */}
        <div
          style={{
            position: "absolute",
            top: "-180px",
            right: "-120px",
            width: "560px",
            height: "560px",
            borderRadius: "9999px",
            background:
              "radial-gradient(circle, rgba(36, 176, 145, 0.24) 0%, rgba(9, 18, 16, 0) 70%)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: "-220px",
            left: "-140px",
            width: "520px",
            height: "520px",
            borderRadius: "9999px",
            background:
              "radial-gradient(circle, rgba(12, 140, 117, 0.22) 0%, rgba(9, 18, 16, 0) 70%)",
            display: "flex",
          }}
        />

        {/* Subtle inner border frame */}
        <div
          style={{
            position: "absolute",
            top: "20px",
            left: "20px",
            right: "20px",
            bottom: "20px",
            borderRadius: "24px",
            border: "1px solid rgba(31, 51, 46, 0.9)",
            display: "flex",
          }}
        />

        {/* Left column: Brand, headline, value prop, capability pills */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "610px",
            height: "490px",
            position: "relative",
          }}
        >
          {/* Brand header */}
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "14px",
                backgroundColor: "#0c3e35",
                border: "1px solid rgba(93, 229, 199, 0.3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg width="34" height="34" viewBox="0 0 64 64" fill="none">
                <rect
                  x="14"
                  y="20"
                  width="36"
                  height="27"
                  rx="7"
                  stroke="#FFFFFF"
                  strokeWidth="4"
                />
                <path
                  d="M32 11V20"
                  stroke="#FFFFFF"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <circle cx="32" cy="9" r="3.5" fill="#5DE5C7" />
                <circle cx="24" cy="33" r="3.2" fill="#FFFFFF" />
                <circle cx="40" cy="33" r="3.2" fill="#FFFFFF" />
                <path
                  d="M24 41H40"
                  stroke="#5DE5C7"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <span
                style={{
                  fontSize: "30px",
                  fontWeight: 700,
                  letterSpacing: "-0.02em",
                  color: "#f3f5f4",
                }}
              >
                Recruiza
              </span>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "6px 14px",
                  borderRadius: "9999px",
                  backgroundColor: "#101c19",
                  border: "1px solid #1f332e",
                  fontSize: "15px",
                  color: "#5de5c7",
                }}
              >
                <div
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "9999px",
                    backgroundColor: "#24b091",
                    display: "flex",
                  }}
                />
                <span>AI Recruitment Platform</span>
              </div>
            </div>
          </div>

          {/* Main headline & description */}
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                fontSize: "52px",
                lineHeight: 1.1,
                letterSpacing: "-0.03em",
                fontWeight: 700,
                color: "#f3f5f4",
              }}
            >
              <span>AI screens candidates</span>
              <span style={{ color: "#5de5c7" }}>the moment they apply.</span>
            </div>

            <div
              style={{
                fontSize: "21px",
                lineHeight: 1.45,
                color: "#9db3ac",
                maxWidth: "580px",
                display: "flex",
              }}
            >
              Automate PDF resume screening, share public job apply links, and
              book qualified candidates into open interviewer slots.
            </div>
          </div>

          {/* Capability pills */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {FEATURE_PILLS.map((label) => (
              <div
                key={label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "10px 16px",
                  borderRadius: "12px",
                  backgroundColor: "#101c19",
                  border: "1px solid #1f332e",
                  fontSize: "15px",
                  color: "#d9e4e0",
                }}
              >
                <div
                  style={{
                    width: "7px",
                    height: "7px",
                    borderRadius: "9999px",
                    backgroundColor: "#24b091",
                    display: "flex",
                  }}
                />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right column: Workspace preview card */}
        <div
          style={{
            width: "435px",
            height: "470px",
            borderRadius: "22px",
            backgroundColor: "#101c19",
            border: "1px solid #1f332e",
            padding: "24px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            position: "relative",
          }}
        >
          {/* Card top bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingBottom: "16px",
              borderBottom: "1px solid #1f332e",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <span style={{ fontSize: "13px", color: "#889e97" }}>
                ACTIVE PIPELINE
              </span>
              <span style={{ fontSize: "18px", fontWeight: 600, color: "#f3f5f4" }}>
                Senior Product Engineer
              </span>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 12px",
                borderRadius: "9999px",
                backgroundColor: "rgba(36, 176, 145, 0.14)",
                border: "1px solid rgba(36, 176, 145, 0.35)",
                fontSize: "13px",
                color: "#5de5c7",
              }}
            >
              <span>Live Link</span>
            </div>
          </div>

          {/* Candidate evaluation highlight */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "14px",
              padding: "18px",
              borderRadius: "16px",
              backgroundColor: "#0c1614",
              border: "1px solid #1f332e",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "9999px",
                    backgroundColor: "#0c3e35",
                    border: "1px solid #24b091",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "15px",
                    fontWeight: 700,
                    color: "#5de5c7",
                  }}
                >
                  AM
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  <span style={{ fontSize: "17px", fontWeight: 600, color: "#f3f5f4" }}>
                    Aarav Mehta
                  </span>
                  <span style={{ fontSize: "13px", color: "#889e97" }}>
                    Resume screened in 4s
                  </span>
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  padding: "6px 12px",
                  borderRadius: "10px",
                  backgroundColor: "#0c3e35",
                  color: "#5de5c7",
                  fontSize: "15px",
                  fontWeight: 700,
                }}
              >
                92% Match
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {MATCHED_SKILLS.map((skill) => (
                <div
                  key={skill}
                  style={{
                    display: "flex",
                    padding: "5px 10px",
                    borderRadius: "8px",
                    backgroundColor: "#162723",
                    border: "1px solid #1f332e",
                    fontSize: "13px",
                    color: "#cde0d9",
                  }}
                >
                  {skill}
                </div>
              ))}
            </div>
          </div>

          {/* Pipeline automation steps */}
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {PIPELINE_STEPS.map((item) => (
              <div
                key={item.step}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "12px 14px",
                  borderRadius: "12px",
                  backgroundColor: "#0c1614",
                  border: "1px solid #1a2d28",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <span
                    style={{
                      fontSize: "13px",
                      fontWeight: 700,
                      color: item.accent,
                    }}
                  >
                    {item.step}
                  </span>
                  <span style={{ fontSize: "15px", color: "#e5ece9" }}>
                    {item.label}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    padding: "4px 10px",
                    borderRadius: "8px",
                    backgroundColor: item.pillBg,
                    color: item.pillColor,
                    fontSize: "13px",
                    fontWeight: 600,
                  }}
                >
                  {item.status}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    {
      ...SOCIAL_IMAGE_SIZE,
    }
  );
}
