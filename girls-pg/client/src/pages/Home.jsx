import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { PG, FACILITIES } from "../config.js";
import RoomCard from "../components/RoomCard.jsx";

export default function Home() {
  const [rooms, setRooms] = useState([]);

  useEffect(() => {
    api.getRooms({ available: "true" }).then((r) => setRooms(r.slice(0, 3))).catch(() => {});
  }, []);

  return (
    <>
      {/* Hero */}
      <section className="bg-blush">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-14 md:grid-cols-2 md:py-20">
          <div>
            <h1 className="text-4xl font-bold leading-tight text-plum md:text-5xl">
              A room that feels like home, close to everything you need
            </h1>
            <p className="mt-4 max-w-md text-lg text-gray-700">{PG.tagline}.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/rooms" className="btn">Find your room</Link>
              <a
                href={`https://wa.me/${PG.whatsapp}`}
                target="_blank"
                rel="noreferrer"
                className="btn-outline"
              >
                Chat on WhatsApp
              </a>
            </div>
          </div>

          {/* Quick room search */}
          <QuickSearch />
        </div>
      </section>

      {/* Facilities */}
      <section className="mx-auto max-w-6xl px-5 py-14">
        <h2 className="text-3xl font-bold text-plum">What you get with every stay</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FACILITIES.map((f) => (
            <div key={f.title} className="rounded-2xl bg-sage p-5">
              <h3 className="text-lg font-bold">{f.title}</h3>
              <p className="mt-1 text-sm text-gray-700">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Available rooms */}
      <section className="mx-auto max-w-6xl px-5 pb-16">
        <div className="flex items-end justify-between">
          <h2 className="text-3xl font-bold text-plum">Rooms with beds free now</h2>
          <Link to="/rooms" className="font-medium text-rose hover:underline">See all rooms</Link>
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {rooms.map((r) => <RoomCard key={r._id} room={r} />)}
          {rooms.length === 0 && <p className="text-gray-600">Rooms will appear here once they are added.</p>}
        </div>
      </section>
    </>
  );
}

function QuickSearch() {
  const [sharing, setSharing] = useState("Double");
  const [type, setType] = useState("Any");

  const query = new URLSearchParams({ sharing, type }).toString();

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold">Find your suitable room</h2>
      <div className="mt-4 space-y-3">
        <FilterSelect label="Room sharing" value={sharing} onChange={setSharing} options={SHARING_OPTIONS} />
        <FilterSelect label="Room type" value={type} onChange={setType} options={TYPE_OPTIONS} />
      </div>
      <Link to={`/rooms?${query}`} className="btn mt-5 w-full">Show matching rooms</Link>
    </div>
  );
}

export const SHARING_OPTIONS = [
  { value: "Double", label: "Double sharing" },
  { value: "Single", label: "Single sharing (private room)" },
];
export const TYPE_OPTIONS = [
  { value: "Any", label: "Any" },
  { value: "AC", label: "AC" },
  { value: "Non-AC", label: "Non-AC" },
];

export function FilterSelect({ label, value, onChange, options }) {
  const id = label.replace(/\s/g, "-").toLowerCase();
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}
