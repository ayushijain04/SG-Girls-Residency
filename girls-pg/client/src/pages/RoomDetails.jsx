import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import { PG, ROOM_FACILITIES } from "../config.js";
import Gallery from "../components/Gallery.jsx";
import { singlePrice, canBeSingle } from "../utils.js";
import EnquiryForm from "../components/EnquiryForm.jsx";

export default function RoomDetails() {
  const { id } = useParams();
  const [room, setRoom] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getRoom(id).then(setRoom).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p className="p-10">{error}. <Link to="/rooms" className="text-rose underline">Back to rooms</Link></p>;
  if (!room) return <p className="p-10">Loading...</p>;

  const available = room.availableBeds > 0;
  const waText = encodeURIComponent(`Hi, I am interested in ${room.name} (${room.sharing} sharing, ₹${room.rent}/month).`);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <Link to="/rooms" className="text-sm text-rose hover:underline">Back to all rooms</Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <Gallery images={room.images} alt={room.name} />

          <h1 className="mt-6 text-3xl font-bold text-plum">{room.name}</h1>
          <p className="mt-1 text-2xl font-semibold">
            ₹{room.rent.toLocaleString("en-IN")}
            <span className="text-base font-normal text-gray-500">
              {room.sharing === "Single" ? " per month" : " per person per month (double sharing)"}
            </span>
          </p>
          {room.sharing !== "Single" && canBeSingle(room) && (
            <p className="mt-1 text-gray-700">
              Single sharing (whole room for you): <strong>₹{singlePrice(room).toLocaleString("en-IN")}</strong> per month
            </p>
          )}

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Detail label="Sharing" value={room.sharing} />
            <Detail label="Room type" value={room.type} />
            <Detail label="Bathroom" value={room.bathroom} />
            <Detail
              label="Beds available"
              value={available ? `${room.availableBeds} of ${room.totalBeds}` : "Full"}
            />
          </dl>

          {room.description && <p className="mt-6 max-w-prose text-gray-700">{room.description}</p>}

          <h2 className="mt-8 text-xl font-bold">Facilities in this room</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {(room.facilities?.length > 0 ? room.facilities : ROOM_FACILITIES).map((f) => (
              <li key={f} className="rounded-full bg-sage px-4 py-1.5 text-sm">{f}</li>
            ))}
          </ul>
        </div>

        <aside className="space-y-4">
          {available ? (
            <EnquiryForm roomId={room._id} roomName={room.name} />
          ) : (
            <p className="rounded-2xl bg-gray-100 p-5">
              This room is full right now. <Link to="/rooms" className="text-rose underline">See rooms with free beds</Link>.
            </p>
          )}
          <div className="flex gap-3">
            <a href={`tel:${PG.phone.replace(/\s/g, "")}`} className="btn-outline flex-1">Call</a>
            <a
              href={`https://wa.me/${PG.whatsapp}?text=${waText}`}
              target="_blank"
              rel="noreferrer"
              className="btn flex-1"
            >
              WhatsApp
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div className="rounded-xl border border-gray-200 p-3">
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className="mt-1 font-semibold">{value}</dd>
    </div>
  );
}
