import { Link } from "react-router-dom";
import { priceFor } from "../utils.js";

export default function RoomCard({ room, sharing = "Double" }) {
  const cover = room.images?.[0]?.url;
  const available = room.availableBeds > 0;
  const single = sharing === "Single";

  return (
    <article className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      {cover ? (
        <img src={cover} alt={room.name} className="h-48 w-full object-cover" loading="lazy" />
      ) : (
        <div className="flex h-48 items-center justify-center bg-sage text-sm text-plum">
          Photos coming soon
        </div>
      )}

      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-xl font-bold">{room.name}</h3>
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              available ? "bg-sage text-plum-dark" : "bg-gray-100 text-gray-500"
            }`}
          >
            {available ? `${room.availableBeds} bed${room.availableBeds > 1 ? "s" : ""} free` : "Full"}
          </span>
        </div>

        <p className="mt-1 text-sm text-gray-600">
          {single ? "Single sharing (private)" : `${room.sharing} sharing`}, {room.type}, {room.bathroom.toLowerCase()} bathroom
        </p>

        <p className="mt-3 text-lg font-semibold">
          ₹{priceFor(room, sharing).toLocaleString("en-IN")}
          <span className="text-sm font-normal text-gray-500">
            {single ? " per month, whole room" : " per person per month"}
          </span>
        </p>

        <Link to={`/rooms/${room._id}`} className="btn mt-4 w-full">View room</Link>
      </div>
    </article>
  );
}
