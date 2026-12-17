import { Link } from "react-router-dom";
import { PG } from "../config.js";
import Logo from "./Logo.jsx";

export default function Footer() {
  return (
    <footer className="bg-plum-dark text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-3">
            <div className="shrink-0 rounded-xl bg-white px-3 py-2">
              <Logo className="h-14" alt="" />
            </div>
            <h3 className="font-display text-2xl font-bold leading-tight">{PG.name}</h3>
          </div>
          <p className="mt-2 max-w-xs text-sm text-white/75">{PG.tagline}</p>
        </div>
        <div className="text-sm text-white/85">
          <p>{PG.address}</p>
          <p className="mt-2">{PG.phone}</p>
          <p>{PG.email}</p>
        </div>
        <ul className="space-y-1 text-sm text-white/85">
          <li><Link to="/rooms" className="hover:underline">Explore rooms</Link></li>
          <li><Link to="/contact" className="hover:underline">Contact us</Link></li>
          <li><Link to="/login" className="hover:underline">Log in</Link></li>
        </ul>
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs text-white/60">
        © {new Date().getFullYear()} {PG.name}. All rights reserved.
      </p>
    </footer>
  );
}
