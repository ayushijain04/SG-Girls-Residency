import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { SINGLE_SHARING_EXTRA } from "../config.js";
import { canBeSingle } from "../utils.js";
import RoomCard from "../components/RoomCard.jsx";
import { FilterSelect, SHARING_OPTIONS, TYPE_OPTIONS } from "./Home.jsx";

export default function Rooms() {
  const [params, setParams] = useSearchParams();
  const sharing = params.get("sharing") === "Single" ? "Single" : "Double";
  const type = params.get("type") || "Any";

  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    next.set(key, value);
    setParams(next, { replace: true });
  };

  useEffect(() => {
    setLoading(true);
    setError("");
    api
      .getRooms({ type, available: "true" })
      .then(setRooms)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [type]);

  // Single sharing needs a room with nobody else in it
  const shown = sharing === "Single" ? rooms.filter(canBeSingle) : rooms;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <h1 className="text-3xl font-bold text-plum">Find your perfect room</h1>

      <div className="mt-6 rounded-2xl bg-blush p-5">
        <div className="grid gap-4 md:grid-cols-2">
          <FilterSelect label="Room sharing" value={sharing} onChange={(v) => setFilter("sharing", v)} options={SHARING_OPTIONS} />
          <FilterSelect label="Room type" value={type} onChange={(v) => setFilter("type", v)} options={TYPE_OPTIONS} />
        </div>
        <p className="mt-3 text-sm text-gray-700">
          {sharing === "Single"
            ? `Single sharing gives you the whole room to yourself. The rent is double the sharing rent plus ₹${SINGLE_SHARING_EXTRA}.`
            : "Double sharing means you share the room with one other girl. Rent is per person."}
        </p>
      </div>

      <h2 className="mt-8 text-xl font-semibold">
        {loading ? "Searching..." : `${shown.length} room${shown.length === 1 ? "" : "s"} available`}
      </h2>

      {error && <p role="alert" className="mt-4 text-red-600">{error}. Check that the server is running.</p>}

      <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((r) => <RoomCard key={r._id} room={r} sharing={sharing} />)}
      </div>

      {!loading && !error && shown.length === 0 && (
        <p className="mt-4 text-gray-600">
          No rooms match right now.
          {sharing === "Single" && " Single sharing needs a room that is completely empty. Try double sharing, or contact us."}
        </p>
      )}
    </div>
  );
}
