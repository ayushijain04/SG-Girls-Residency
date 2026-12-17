import { PG } from "../config.js";

export default function Contact() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <h1 className="text-3xl font-bold text-plum">Contact us</h1>
      <p className="mt-2 max-w-prose text-gray-700">
        Call or message to book a visit. We reply to WhatsApp messages fastest.
      </p>

      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <div className="space-y-4">
          <Info label="Phone" value={PG.phone} href={`tel:${PG.phone.replace(/\s/g, "")}`} />
          <Info label="WhatsApp" value="Message us" href={`https://wa.me/${PG.whatsapp}`} />
          <Info label="Email" value={PG.email} href={`mailto:${PG.email}`} />
          <Info label="Address" value={PG.address} />
        </div>

        {PG.mapEmbedUrl ? (
          <iframe
            title="PG location"
            src={PG.mapEmbedUrl}
            className="h-72 w-full rounded-2xl border-0"
            loading="lazy"
          />
        ) : (
          <div className="flex h-72 items-center justify-center rounded-2xl bg-sage p-5 text-center text-sm text-plum">
            Add your Google Maps embed link in src/config.js to show the location here.
          </div>
        )}
      </div>
    </div>
  );
}

function Info({ label, value, href }) {
  return (
    <div className="rounded-xl border border-gray-200 p-4">
      <p className="text-sm text-gray-500">{label}</p>
      {href ? (
        <a href={href} className="font-semibold text-rose hover:underline">{value}</a>
      ) : (
        <p className="font-semibold">{value}</p>
      )}
    </div>
  );
}
