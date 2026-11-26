import axios from 'axios';
import nodemailer, { type Transporter, type SendMailOptions } from 'nodemailer';
import { config } from '../config/env';

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  icalEvent?: {
    content: string;
    filename?: string;
    method?: 'REQUEST' | 'CANCEL';
  };
}

export interface SendEmailResult {
  sent: boolean;
  mode: 'resend' | 'smtp' | 'console';
  to: string;
  subject: string;
  error?: string;
}

export interface InterviewConfirmationEmailPayload {
  candidateName: string;
  candidateEmail: string;
  interviewerName: string;
  interviewerEmail: string;
  jobTitle: string;
  roundName: string;
  roundNumber: number;
  scheduledAt: Date;
  durationMinutes: number;
  status: string;
  feedbackUrl?: string;
  meetingLink?: string;
  googleCalendarUrl?: string;
  outlookCalendarUrl?: string;
  office365CalendarUrl?: string;
  icsData?: string;
  isRescheduled?: boolean;
}

const formatInterviewDateTime = (date: Date) => {
  const iso = date.toISOString();
  const readable = date.toUTCString();
  return { iso, readable };
};

export const formatResendFrom = (raw: string | undefined): string => {
  if (!raw) return 'onboarding@resend.dev';
  const clean = raw.trim();
  const match = clean.match(/<([^>]+)>/);
  if (match) {
    const email = match[1].trim();
    const rawName = clean.replace(/<[^>]+>/, '').replace(/["']/g, '').trim();
    return rawName ? `${rawName} <${email}>` : email;
  }
  return clean.replace(/["']/g, '').trim() || 'onboarding@resend.dev';
};

let transporter: Transporter | null = null;
let lastTransporterConfig = '';

const getTransporter = (): Transporter => {
  const currentKey = `${config.smtp.host}:${config.smtp.port}:${config.smtp.secure}:${config.smtp.user}:${config.smtp.pass}`;
  if (!transporter || lastTransporterConfig !== currentKey) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure || config.smtp.port === 465,
      auth:
        config.smtp.user && config.smtp.pass
          ? {
              user: config.smtp.user,
              pass: config.smtp.pass,
            }
          : undefined,
    });
    lastTransporterConfig = currentKey;
  }
  return transporter;
};

const sendViaSmtp = async (input: SendEmailInput): Promise<void> => {
  const mailer = getTransporter();
  const fromAddress = config.smtp.from || config.smtp.user || 'no-reply@ai-hr-recruiter.local';

  const mailOptions: SendMailOptions = {
    from: fromAddress,
    to: input.to,
    subject: input.subject,
    text: input.text,
    html: input.html,
  };

  if (input.icalEvent) {
    const filename = input.icalEvent.filename || 'invite.ics';
    const method = input.icalEvent.method || 'REQUEST';

    // 1. Standard iCal calendar event format recognized by Google Calendar & Outlook
    mailOptions.icalEvent = {
      filename,
      method,
      content: input.icalEvent.content,
    };

    // 2. MIME calendar attachment so email clients display direct RSVP buttons
    mailOptions.attachments = [
      {
        filename,
        content: input.icalEvent.content,
        contentType: `text/calendar; charset=UTF-8; method=${method}`,
      },
    ];
  }

  await mailer.sendMail(mailOptions);
};

export const sendEmail = async (input: SendEmailInput): Promise<SendEmailResult> => {
  // 1. Prioritize SMTP (e.g. Gmail App Password) when configured with host and user
  if (config.smtp.host && config.smtp.user) {
    try {
      await sendViaSmtp(input);
      console.log(`[EmailService] Email successfully sent via SMTP (${config.smtp.host}) to ${input.to}`);
      return { sent: true, mode: 'smtp', to: input.to, subject: input.subject };
    } catch (error: any) {
      console.error(`[EmailService] Failed to send email via SMTP to ${input.to}:`, error?.message || error);
      // Fallback to Resend only if available, otherwise return the SMTP error
      if (!config.resendApiKey) {
        return {
          sent: false,
          mode: 'smtp',
          to: input.to,
          subject: input.subject,
          error: error?.message || 'Failed to send email via SMTP',
        };
      }
      console.log(`[EmailService] Attempting fallback to Resend for ${input.to}...`);
    }
  }

  // 2. Resend API
  if (config.resendApiKey) {
    try {
      const resendPayload: any = {
        from: formatResendFrom(config.smtp.from),
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      };

      if (input.icalEvent) {
        resendPayload.attachments = [
          {
            filename: input.icalEvent.filename || 'invite.ics',
            content: Buffer.from(input.icalEvent.content).toString('base64'),
            contentType: 'text/calendar',
          },
        ];
      }

      await axios.post(
        'https://api.resend.com/emails',
        resendPayload,
        {
          headers: {
            Authorization: `Bearer ${config.resendApiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 10000,
        }
      );
      return { sent: true, mode: 'resend', to: input.to, subject: input.subject };
    } catch (error: any) {
      const resendErr = error.response?.data?.message || JSON.stringify(error.response?.data) || error?.message;
      console.error(`[EmailService] Failed to send email via Resend to ${input.to}:`, resendErr);
      return {
        sent: false,
        mode: 'resend',
        to: input.to,
        subject: input.subject,
        error: resendErr || 'Failed to send email via Resend',
      };
    }
  }

  // 3. SMTP without authentication or fallback
  if (config.smtp.host) {
    try {
      await sendViaSmtp(input);
      return { sent: true, mode: 'smtp', to: input.to, subject: input.subject };
    } catch (error: any) {
      return {
        sent: false,
        mode: 'smtp',
        to: input.to,
        subject: input.subject,
        error: error?.message || 'Failed to send email via SMTP',
      };
    }
  }

  console.info(
    `[EmailService] (console fallback) To: ${input.to} | Subject: ${input.subject}\n${input.text}`
  );
  return { sent: true, mode: 'console', to: input.to, subject: input.subject };
};

export const sendInterviewConfirmationEmails = async (
  payload: InterviewConfirmationEmailPayload
): Promise<{
  candidate: SendEmailResult;
  interviewer: SendEmailResult;
}> => {
  const { iso, readable } = formatInterviewDateTime(payload.scheduledAt);

  const meetingLineText = payload.meetingLink
    ? `- Video Meeting Link: ${payload.meetingLink}\n`
    : '';

  const calendarLinksText = [
    payload.googleCalendarUrl ? `- Add to Google Calendar: ${payload.googleCalendarUrl}` : '',
    payload.outlookCalendarUrl ? `- Add to Outlook Calendar: ${payload.outlookCalendarUrl}` : '',
    payload.office365CalendarUrl ? `- Add to Office 365 Calendar: ${payload.office365CalendarUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const meetingLineHtml = payload.meetingLink
    ? `<li><strong>Video Meeting Link:</strong> <a href="${payload.meetingLink}" target="_blank" style="color: #1a73e8; font-weight: bold;">${payload.meetingLink}</a></li>`
    : '';

  const calendarButtonsHtml = `
    <div style="margin: 20px 0; padding: 15px; background: #f8f9fa; border-radius: 8px; border: 1px solid #e9ecef;">
      <p style="margin: 0 0 10px 0; font-weight: bold; color: #495057;">📅 Add this interview to your calendar:</p>
      <div style="display: flex; gap: 10px; flex-wrap: wrap;">
        ${
          payload.googleCalendarUrl
            ? `<a href="${payload.googleCalendarUrl}" target="_blank" style="display: inline-block; padding: 8px 14px; background: #4285F4; color: #ffffff; text-decoration: none; border-radius: 4px; font-size: 13px; font-weight: bold;">Add to Google Calendar</a>`
            : ''
        }
        ${
          payload.outlookCalendarUrl
            ? `<a href="${payload.outlookCalendarUrl}" target="_blank" style="display: inline-block; padding: 8px 14px; background: #0078D4; color: #ffffff; text-decoration: none; border-radius: 4px; font-size: 13px; font-weight: bold;">Add to Outlook</a>`
            : ''
        }
        ${
          payload.office365CalendarUrl
            ? `<a href="${payload.office365CalendarUrl}" target="_blank" style="display: inline-block; padding: 8px 14px; background: #D83B01; color: #ffffff; text-decoration: none; border-radius: 4px; font-size: 13px; font-weight: bold;">Add to Office 365</a>`
            : ''
        }
      </div>
    </div>
  `;

  const isRescheduled = Boolean(payload.isRescheduled);

  const candidateSubject = isRescheduled
    ? `Interview Rescheduled: ${payload.jobTitle} - ${payload.roundName}`
    : `Interview Confirmed: ${payload.jobTitle} - ${payload.roundName}`;
  const candidateHeader = isRescheduled ? 'Interview Rescheduled' : 'Interview Confirmed';
  const candidateIntro = isRescheduled
    ? `Your interview for "${payload.jobTitle}" has been rescheduled to a new date and time.`
    : `Congratulations! Your application for "${payload.jobTitle}" has progressed and your interview has been scheduled.`;
  const candidateIntroHtml = isRescheduled
    ? `Your interview for <strong>${payload.jobTitle}</strong> has been rescheduled to a new date and time.`
    : `Congratulations! Your application for <strong>${payload.jobTitle}</strong> has progressed and your interview has been scheduled.`;

  const candidateText = [
    `Hello ${payload.candidateName},`,
    '',
    candidateIntro,
    '',
    `Interview Details:`,
    `- Position: ${payload.jobTitle}`,
    `- Round: Round ${payload.roundNumber} - ${payload.roundName}`,
    `- Date & Time (UTC): ${readable} (${iso})`,
    `- Duration: ${payload.durationMinutes} minutes`,
    ...(payload.interviewerName || payload.interviewerEmail
      ? [`- Interviewer: ${payload.interviewerName || ''} ${payload.interviewerEmail ? `(${payload.interviewerEmail})` : ''}`]
      : []),
    `- Status: ${payload.status}`,
    meetingLineText,
    ...(calendarLinksText ? ['', 'Add to your calendar:', calendarLinksText] : []),
    '',
    `Please ensure you are available a few minutes before the scheduled start time.`,
    '',
    `Best regards,`,
    `AI HR Recruiter Team`,
  ].join('\n');

  const interviewerLineHtml = payload.interviewerName || payload.interviewerEmail
    ? `<li><strong>Interviewer:</strong> ${payload.interviewerName || ''} ${payload.interviewerEmail ? `(${payload.interviewerEmail})` : ''}</li>`
    : '';

  const candidateHtml = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222; max-width: 600px;">
      <h2>${candidateHeader}</h2>
      <p>Hello ${payload.candidateName},</p>
      <p>${candidateIntroHtml}</p>
      <ul>
        <li><strong>Position:</strong> ${payload.jobTitle}</li>
        <li><strong>Round:</strong> Round ${payload.roundNumber} - ${payload.roundName}</li>
        <li><strong>Date &amp; Time (UTC):</strong> ${readable} (${iso})</li>
        <li><strong>Duration:</strong> ${payload.durationMinutes} minutes</li>
        ${interviewerLineHtml}
        <li><strong>Status:</strong> ${payload.status}</li>
        ${meetingLineHtml}
      </ul>
      ${calendarButtonsHtml}
      <p>Please ensure you are ready a few minutes before the scheduled time.</p>
      <p>Best regards,<br/>AI HR Recruiter Team</p>
    </div>
  `.trim();

  const interviewerSubject = isRescheduled
    ? `Interview Rescheduled: ${payload.candidateName} for ${payload.jobTitle}`
    : `New Interview Assigned: ${payload.candidateName} for ${payload.jobTitle}`;
  const interviewerHeader = isRescheduled ? 'Interview Rescheduled' : 'New Interview Scheduled';
  const interviewerIntro = isRescheduled
    ? `The interview with ${payload.candidateName} for "${payload.jobTitle}" has been rescheduled to a new date and time.`
    : `A new interview has been scheduled and assigned to you.`;
  const interviewerIntroHtml = isRescheduled
    ? `The interview with <strong>${payload.candidateName}</strong> for <strong>${payload.jobTitle}</strong> has been rescheduled to a new date and time.`
    : `A new interview has been scheduled and assigned to you.`;

  const interviewerText = [
    `Hello ${payload.interviewerName},`,
    '',
    interviewerIntro,
    '',
    `Interview Details:`,
    `- Candidate: ${payload.candidateName} (${payload.candidateEmail})`,
    `- Position: ${payload.jobTitle}`,
    `- Round: Round ${payload.roundNumber} - ${payload.roundName}`,
    `- Date & Time (UTC): ${readable} (${iso})`,
    `- Duration: ${payload.durationMinutes} minutes`,
    `- Status: ${payload.status}`,
    meetingLineText,
    ...(calendarLinksText ? ['', 'Add to your calendar:', calendarLinksText] : []),
    ...(payload.feedbackUrl ? ['', `Submit Feedback Link: ${payload.feedbackUrl}`] : []),
    '',
    `Best regards,`,
    `AI HR Recruiter Team`,
  ].join('\n');

  const interviewerHtml = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222; max-width: 600px;">
      <h2>${interviewerHeader}</h2>
      <p>Hello ${payload.interviewerName},</p>
      <p>${interviewerIntroHtml}</p>
      <ul>
        <li><strong>Candidate:</strong> ${payload.candidateName} (${payload.candidateEmail})</li>
        <li><strong>Position:</strong> ${payload.jobTitle}</li>
        <li><strong>Round:</strong> Round ${payload.roundNumber} - ${payload.roundName}</li>
        <li><strong>Date &amp; Time (UTC):</strong> ${readable} (${iso})</li>
        <li><strong>Duration:</strong> ${payload.durationMinutes} minutes</li>
        <li><strong>Status:</strong> ${payload.status}</li>
        ${meetingLineHtml}
      </ul>
      ${calendarButtonsHtml}
      ${
        payload.feedbackUrl
          ? `<p><a href="${payload.feedbackUrl}" style="display: inline-block; padding: 10px 18px; background: #198754; color: #ffffff; text-decoration: none; border-radius: 4px; font-weight: bold;">Submit Interview Feedback</a></p>`
          : ''
      }
      <p>Best regards,<br/>AI HR Recruiter Team</p>
    </div>
  `.trim();

  const icalEvent = payload.icsData
    ? {
        content: payload.icsData,
        filename: isRescheduled ? 'interview-rescheduled.ics' : 'interview-invite.ics',
        method: 'REQUEST' as const,
      }
    : undefined;

  const candidatePromise = sendEmail({
    to: payload.candidateEmail,
    subject: candidateSubject,
    text: candidateText,
    html: candidateHtml,
    icalEvent,
  });

  const interviewerPromise = payload.interviewerEmail
    ? sendEmail({
        to: payload.interviewerEmail,
        subject: interviewerSubject,
        text: interviewerText,
        html: interviewerHtml,
        icalEvent,
      })
    : Promise.resolve({ sent: false, mode: 'console' as const, to: '', subject: interviewerSubject });

  const [candidate, interviewer] = await Promise.all([candidatePromise, interviewerPromise]);

  return { candidate, interviewer };
};

export interface CandidateDecisionEmailPayload {
  candidateName: string;
  candidateEmail: string;
  jobTitle: string;
  decisionStatus: 'offered' | 'hired' | 'rejected';
  notes?: string | null;
}

export const sendCandidateDecisionEmail = async (
  payload: CandidateDecisionEmailPayload
): Promise<SendEmailResult> => {
  const isRejected = payload.decisionStatus === 'rejected';
  const subject = isRejected
    ? `Application Update: ${payload.jobTitle}`
    : `Congratulations! Offer / Selection Update for ${payload.jobTitle}`;

  const notesBlock = payload.notes ? `\nAdditional Notes:\n${payload.notes}\n` : '';

  const text = isRejected
    ? [
        `Hello ${payload.candidateName},`,
        '',
        `Thank you for taking the time to apply and interview for the "${payload.jobTitle}" position.`,
        `After review of your application, we regret to inform you that we will not be moving forward with your application at this time.`,
        notesBlock,
        `We appreciate your interest and wish you the best in your career.`,
        '',
        `Best regards,`,
        `AI HR Recruiter Team`,
      ].join('\n')
    : [
        `Hello ${payload.candidateName},`,
        '',
        `Congratulations! Regarding your application for "${payload.jobTitle}", we are pleased to inform you that you have been selected (${payload.decisionStatus}).`,
        notesBlock,
        `Our team will follow up shortly with the next steps.`,
        '',
        `Best regards,`,
        `AI HR Recruiter Team`,
      ].join('\n');

  const html = isRejected
    ? `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222;">
        <h2>Application Update</h2>
        <p>Hello ${payload.candidateName},</p>
        <p>Thank you for taking the time to apply and interview for the <strong>${payload.jobTitle}</strong> position.</p>
        <p>After review of your application, we regret to inform you that we will not be moving forward with your application at this time.</p>
        ${payload.notes ? `<p><strong>Notes:</strong> ${payload.notes}</p>` : ''}
        <p>We appreciate your interest and wish you the best in your career.</p>
        <p>Best regards,<br/>AI HR Recruiter Team</p>
      </div>
    `.trim()
    : `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222;">
        <h2>Congratulations!</h2>
        <p>Hello ${payload.candidateName},</p>
        <p>Regarding your application for <strong>${payload.jobTitle}</strong>, we are pleased to inform you that you have been selected (<strong>${payload.decisionStatus}</strong>).</p>
        ${payload.notes ? `<p><strong>Notes:</strong> ${payload.notes}</p>` : ''}
        <p>Our team will follow up shortly with the next steps.</p>
        <p>Best regards,<br/>AI HR Recruiter Team</p>
      </div>
    `.trim();

  return sendEmail({
    to: payload.candidateEmail,
    subject,
    text,
    html,
  });
};

export interface TeamMemberInvitationEmailPayload {
  toEmail: string;
  orgName: string;
  role: string;
  inviterEmail?: string;
  password?: string;
  loginUrl?: string;
}

export const sendTeamMemberInvitationEmail = async (
  payload: TeamMemberInvitationEmailPayload
): Promise<SendEmailResult> => {
  const loginUrl = payload.loginUrl || `${config.frontendUrl}/login`;
  const subject = `You've been invited to join ${payload.orgName} on AI HR Recruiter`;

  const credentialsText = payload.password
    ? `\nYour Login Credentials:\nEmail: ${payload.toEmail}\nPassword: ${payload.password}\n`
    : `\nYou can sign in using your existing account with email: ${payload.toEmail}\n`;

  const text = [
    `Hello,`,
    '',
    `You have been invited${payload.inviterEmail ? ` by ${payload.inviterEmail}` : ''} to join "${payload.orgName}" as a ${payload.role} on AI HR Recruiter.`,
    credentialsText,
    `Log in here: ${loginUrl}`,
    '',
    `Best regards,`,
    `AI HR Recruiter Team`,
  ].join('\n');

  const credentialsHtml = payload.password
    ? `
      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #5E6AD2; padding: 14px 18px; margin: 18px 0; border-radius: 6px;">
        <p style="margin: 0 0 8px 0; font-size: 13px; font-weight: 600; color: #0f172a;">Your Login Credentials:</p>
        <p style="margin: 0 0 6px 0; font-size: 13px; color: #334155;"><strong>Login URL:</strong> <a href="${loginUrl}" style="color: #5E6AD2; text-decoration: underline;">${loginUrl}</a></p>
        <p style="margin: 0 0 6px 0; font-size: 13px; color: #334155;"><strong>Email:</strong> ${payload.toEmail}</p>
        <p style="margin: 0; font-size: 13px; color: #334155;"><strong>Password:</strong> <code style="background: #e2e8f0; padding: 2px 8px; border-radius: 4px; font-family: monospace; font-size: 13px; font-weight: 600; color: #1e293b;">${payload.password}</code></p>
      </div>
    `
    : `
      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #5E6AD2; padding: 14px 18px; margin: 18px 0; border-radius: 6px;">
        <p style="margin: 0 0 6px 0; font-size: 13px; color: #334155;">You can sign in with your existing account at <a href="${loginUrl}" style="color: #5E6AD2; text-decoration: underline;">${loginUrl}</a> using <strong>${payload.toEmail}</strong>.</p>
      </div>
    `;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 580px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #0f172a; margin-top: 0; font-size: 20px;">Workspace Invitation</h2>
      <p style="font-size: 14px;">Hello,</p>
      <p style="font-size: 14px;">
        You have been invited${payload.inviterEmail ? ` by <strong>${payload.inviterEmail}</strong>` : ''} to join and collaborate on <strong>${payload.orgName}</strong> on the AI HR Recruiter platform.
      </p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px;">
        <tr>
          <td style="padding: 6px 0; color: #64748b; width: 120px;">Workspace:</td>
          <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${payload.orgName}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748b;">Assigned Role:</td>
          <td style="padding: 6px 0; font-weight: 600; color: #0f172a; text-transform: capitalize;">${payload.role}</td>
        </tr>
      </table>

      ${credentialsHtml}

      <div style="margin: 24px 0;">
        <a href="${loginUrl}" style="background-color: #5E6AD2; color: #ffffff; padding: 11px 22px; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 600; display: inline-block;">
          Sign In to Workspace
        </a>
      </div>

      <p style="font-size: 12px; color: #94a3b8; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 12px;">
        If you did not expect this invitation or believe this was sent in error, you can safely ignore this email.
      </p>
      <p style="font-size: 13px; color: #64748b; margin-bottom: 0;">Best regards,<br/>AI HR Recruiter Team</p>
    </div>
  `.trim();

  return sendEmail({
    to: payload.toEmail,
    subject,
    text,
    html,
  });
};

