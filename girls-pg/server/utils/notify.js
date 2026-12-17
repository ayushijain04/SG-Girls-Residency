import nodemailer from "nodemailer";
import Notification from "../models/Notification.js";
import { sendRentWhatsApp, whatsappConfigured } from "./whatsapp.js";

let transporter; // undefined = not created yet, null = email not configured

function getTransporter() {
  if (transporter !== undefined) return transporter;
  transporter = process.env.SMTP_HOST
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      })
    : null;
  return transporter;
}

// Sends an email. Without SMTP set up it prints the email in the server console while developing.
export async function sendEmail({ to, subject, text, html }) {
  const mailer = getTransporter();
  if (!mailer) {
    if (process.env.NODE_ENV === "production") throw new Error("Email is not configured on the server");
    console.log(`\n[DEV EMAIL] To: ${to}\nSubject: ${subject}\n${text}\n`);
    return;
  }
  await mailer.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
    html,
  });
}

/**
 * Saves an in-app notification, emails it when SMTP is set up,
 * and sends a WhatsApp message when `whatsapp` is given (used for rent reminders).
 */
export async function notify(user, { title, message, type = "info", whatsapp }) {
  await Notification.create({ user: user._id, title, message, type });

  if (user.email && process.env.SMTP_HOST) {
    try {
      await sendEmail({ to: user.email, subject: title, text: message });
    } catch (err) {
      console.error("Email failed:", err.message);
    }
  }

  if (whatsapp && user.phone) {
    try {
      await sendRentWhatsApp(user.phone, whatsapp);
    } catch (err) {
      console.error("WhatsApp failed:", err.message);
    }
  }
}

// Turns a technical sending error into a plain explanation
export function explainError(err) {
  const msg = String(err?.message || err);
  if (err?.code === "EAUTH" || /535|Invalid login|Username and Password not accepted/i.test(msg)) {
    return "Gmail rejected the login. Use a Gmail App password (needs 2-Step Verification), not your normal password, typed without spaces. Also check SMTP_USER.";
  }
  if (["ECONNECTION", "ETIMEDOUT", "ESOCKET", "ENOTFOUND", "EDNS"].includes(err?.code)) {
    return "Cannot reach the mail server. Check SMTP_HOST=smtp.gmail.com, SMTP_PORT=587 and your internet connection.";
  }
  return msg;
}

// Printed when the server starts, so you can see straight away whether email and WhatsApp work
export async function checkMessaging() {
  const mailer = getTransporter();
  if (!mailer) {
    console.log("Email: not set up (emails are printed in this terminal while developing)");
  } else {
    try {
      await mailer.verify();
      console.log(`Email: connected, sending as ${process.env.SMTP_USER}`);
    } catch (err) {
      console.error(`Email: PROBLEM. ${explainError(err)}`);
    }
  }
  console.log(
    whatsappConfigured()
      ? "WhatsApp: set up (messages are sent for real)"
      : "WhatsApp: not set up (codes are printed in this terminal while developing, nothing is sent to phones)"
  );
}
