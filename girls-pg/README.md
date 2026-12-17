# Girls PG Website (MERN)

Public site: home, explore rooms with filters, room details with photo gallery, enquiry form, WhatsApp/call buttons.
Resident accounts: girls staying at the PG sign up, pay rent online, get due date reminders and raise complaints.
Owner dashboard: add rooms and photos, assign rooms and rent to residents, track rent payments, handle complaints and enquiries.

## Setup

You need Node.js 18+ and MongoDB (local or MongoDB Atlas).

### 1. Server
```bash
cd server
npm install
cp .env.example .env     # then fill in the values
npm run seed             # creates the admin account + sample rooms
npm run dev              # http://localhost:5000
```

### 2. Client
```bash
cd client
npm install
cp .env.example .env
npm run dev              # http://localhost:5173
```

### 3. Make it yours
- Edit `client/src/config.js`: PG name, phone, WhatsApp number, address, map link, facilities.
- Create a free Cloudinary account and add its keys to `server/.env` so photo uploads work.
- Everyone logs in at `/login`. The owner uses ADMIN_EMAIL / ADMIN_PASSWORD from `.env` (created by `npm run seed`) and lands on the owner dashboard. Residents land on their own dashboard.
- **Online rent payment:** create a Razorpay account and put the TEST keys in `server/.env` (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET). Without them, residents see a message to pay the owner directly, and the owner can use "Mark as paid".
- **Email reminders (optional):** fill in the SMTP_* values in `server/.env`. Without them, reminders appear as in-app notifications.

## How rent and reminders work
1. A girl signs up. The owner opens **Residents**, assigns her a room, rent and due day (1 to 28). The room's free beds drop by one automatically.
2. A rent record is created 7 days before each due date, so she can pay early.
3. Every day at 9:00 AM (India time) the server sends reminders: 3 days before, 1 day before, on the due date, then every 3 days while overdue. Each reminder is sent only once.
4. She pays with Razorpay from her dashboard. The server checks Razorpay's signature before marking it paid. Cash or direct UPI can be recorded by the owner with "Mark as paid".
5. "Create dues and send reminders now" in **Rent payments** runs the same job on demand, which is handy for testing.

## Folder structure
```
server/  config, models (Room, Enquiry, User, Complaint, Payment, Notification), middleware, routes, utils, jobs
client/  src/pages, src/components, src/api.js, src/config.js
```

## API summary
| Method | Route | Access |
|---|---|---|
| GET | /api/rooms?sharing=&type=&minRent=&maxRent=&available=true | public |
| GET | /api/rooms/:id | public |
| POST | /api/enquiries | public |
| POST | /api/auth/login | public |
| POST | /api/auth/register | public (creates a resident) |
| GET | /api/auth/me | logged in |
| POST/PUT/DELETE | /api/rooms, /api/rooms/:id, photos | owner |
| GET/PATCH | /api/residents | owner |
| GET/PATCH | /api/complaints, /api/complaints/:id | owner |
| GET/PATCH/POST | /api/payments, /:id/mark-paid, /run-jobs | owner |
| POST/GET | /api/complaints, /api/complaints/mine | resident |
| GET | /api/payments/mine | resident |
| POST | /api/payments/:id/order, /:id/verify | resident |
| GET/PATCH | /api/notifications/mine, /read-all | logged in |
| GET/PATCH/DELETE | /api/enquiries | owner |

## Before going live
- Use a long random JWT_SECRET and a strong admin password.
- Set CLIENT_URL on the server to your deployed site URL.
- Deploy: client on Vercel/Netlify, server on Render/Railway, database on MongoDB Atlas.

## If you used the first version
The owner account used to live in an `admins` collection. It is now a `users` document with role `admin`. Run `npm run seed` again to create it, then log in at `/login`. The old `admins` collection can be deleted.

## Verification codes, password reset and WhatsApp reminders

**Sign up:** a girl chooses to get her 6-digit code by email or on WhatsApp. The code works for 10 minutes, allows 5 wrong tries, and a new one can be requested after 1 minute. The account is created only after the code is confirmed.

**Log in:** with email or mobile number, plus password.

**Forgot password:** she enters her email and receives a link that works for 30 minutes. The page always gives the same answer, so nobody can find out who has an account.

**Rent reminders** (3 days before, 1 day before, on the due date, then every 3 days while overdue) go to the dashboard, to email (if SMTP is set) and to her mobile number on WhatsApp (if WhatsApp is set up).

### Testing without any email or WhatsApp account
Leave SMTP and WhatsApp blank. While `NODE_ENV` is not `production`, the server prints every email and WhatsApp message (including the code and the reset link) in the server terminal, so you can finish the whole flow on your computer.

### Email setup (needed for real emails)
Fill the SMTP_* lines in `server/.env`. For Gmail, turn on 2-step verification, create an "App password", and use `smtp.gmail.com`, port 587, your Gmail address and that app password. Also set `CLIENT_URL` to your site address, because it is used in the reset link.

### WhatsApp setup (needed for real WhatsApp messages)
Uses Meta's official WhatsApp Business Platform (Cloud API). No SMS sender registration (DLT) is needed.
1. Go to developers.facebook.com, create an app of type Business, and add the **WhatsApp** product. Create or link a Meta Business account.
2. Use a phone number for the PG that you can dedicate to the API. A number already used in the normal WhatsApp app must be moved over first.
3. Create a **System User** access token that does not expire (the temporary token on the setup page lasts only 24 hours). Put it in `WHATSAPP_TOKEN`. Put the **Phone number ID** in `WHATSAPP_PHONE_NUMBER_ID`.
4. In WhatsApp Manager, create these templates and wait for approval (often minutes to a day):
   - **Verification code**: category *Authentication*, button type *Copy code*. Meta writes the wording. Put its name in `WHATSAPP_OTP_TEMPLATE`.
   - **Rent reminder**: category *Utility*, with variables {{1}} name, {{2}} amount, {{3}} date. Example body: `Hi {{1}}, your PG rent of Rs {{2}} is due on {{3}}. Please pay from your resident dashboard.` Put its name in `WHATSAPP_RENT_TEMPLATE`.
   - **Overdue reminder** (optional), same variables. Example: `Hi {{1}}, your PG rent of Rs {{2}} was due on {{3}} and is still unpaid. Please pay as soon as you can.` Put its name in `WHATSAPP_OVERDUE_TEMPLATE`.
5. Set `WHATSAPP_TEMPLATE_LANG` to the language code you chose for the templates (for example `en` or `en_US`).

While developing, Meta gives you a free test number that can message a few phone numbers you add and verify.

**Cost:** Meta charges per delivered message. For India this is roughly 12 to 15 paise for each verification code and each reminder, plus GST. Check the INR rate card in Meta's pricing page, because rates change.

**Good to know**
- The number must be on WhatsApp, or the message will not arrive. That is why the sign-up form asks for the WhatsApp number and offers email as the other choice.
- Residents should agree to get WhatsApp messages. The sign-up form tells them reminders go to that number.
- Do not use unofficial "WhatsApp Web" libraries to send messages automatically. They break WhatsApp's rules and numbers get banned.
