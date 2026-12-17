import { normalizePhone } from "./phone.js";

// WhatsApp Business Platform (Cloud API by Meta).
// Messages sent to people who have not messaged you first must use templates approved by Meta.

export function whatsappConfigured() {
  const e = process.env;
  return Boolean(e.WHATSAPP_TOKEN && e.WHATSAPP_PHONE_NUMBER_ID && e.WHATSAPP_OTP_TEMPLATE && e.WHATSAPP_RENT_TEMPLATE);
}

async function sendTemplate(phone, templateName, components) {
  const version = process.env.WHATSAPP_API_VERSION || "v25.0";
  const res = await fetch(`https://graph.facebook.com/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: phone.replace("+", ""), // digits only, with country code
      type: "template",
      template: {
        name: templateName,
        language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" },
        components,
      },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error?.message || "WhatsApp could not send the message");
}

// While developing without WhatsApp set up, print the message in the server console instead
function devFallback(text, { required }) {
  if (process.env.NODE_ENV === "production") {
    if (required) throw new Error("WhatsApp is not configured on the server");
    return;
  }
  console.log(`\n[DEV WHATSAPP] ${text}\n`);
}

// Verification code. Uses an approved "Authentication" template with a Copy code button.
// The code must be passed twice: once for the message body and once for the button.
export async function sendOtpWhatsApp(phone, code) {
  const to = normalizePhone(phone);
  if (!to) throw new Error("Invalid mobile number");
  if (!whatsappConfigured()) return devFallback(`OTP for ${to}: ${code}`, { required: true });

  return sendTemplate(to, process.env.WHATSAPP_OTP_TEMPLATE, [
    { type: "body", parameters: [{ type: "text", text: code }] },
    { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] },
  ]);
}

/**
 * Rent reminder. Uses an approved "Utility" template whose variables are, in order:
 * {{1}} first name, {{2}} amount, {{3}} due date.
 * kind "overdue" uses WHATSAPP_OVERDUE_TEMPLATE when you have created one.
 */
export async function sendRentWhatsApp(phone, { name, amount, date, kind = "due" }) {
  const to = normalizePhone(phone);
  if (!to) return;
  if (!whatsappConfigured()) {
    return devFallback(`Rent reminder (${kind}) to ${to}: ${name}, Rs ${amount}, ${date}`, { required: false });
  }

  const template =
    kind === "overdue" && process.env.WHATSAPP_OVERDUE_TEMPLATE
      ? process.env.WHATSAPP_OVERDUE_TEMPLATE
      : process.env.WHATSAPP_RENT_TEMPLATE;

  return sendTemplate(to, template, [
    {
      type: "body",
      parameters: [name, amount, date].map((text) => ({ type: "text", text: String(text) })),
    },
  ]);
}
