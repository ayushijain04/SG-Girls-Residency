import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { PG } from "../config.js";
import Brand from "./Brand.jsx";
import { useAuth, homeFor } from "../AuthContext.jsx";

const links = [
  { to: "/", label: "Home" },
  { to: "/rooms", label: "Explore rooms" },
  { to: "/contact", label: "Contact" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const linkClass = ({ isActive }) =>
    `block py-2 font-medium ${isActive ? "text-rose" : "text-ink hover:text-plum"}`;

  const doLogout = () => {
    logout();
    setOpen(false);
    navigate("/");
  };

  const authButtons = user ? (
    <>
      <Link to={homeFor(user)} className="btn" onClick={() => setOpen(false)}>My dashboard</Link>
      <button onClick={doLogout} className="btn-outline">Log out</button>
    </>
  ) : (
    <>
      <Link to="/login" className="btn-outline" onClick={() => setOpen(false)}>Log in</Link>
      <Link to="/signup" className="btn" onClick={() => setOpen(false)}>Sign up</Link>
    </>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/95 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-2">
        <Link to="/" aria-label={`${PG.name}, home`}>
          <Brand size="h-11 md:h-14" />
        </Link>

        <ul className="hidden items-center gap-6 md:flex">
          {links.map((l) => (
            <li key={l.to}>
              <NavLink to={l.to} end className={linkClass}>{l.label}</NavLink>
            </li>
          ))}
          <li className="flex items-center gap-3">{authButtons}</li>
        </ul>

        <button
          className="md:hidden"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span className="text-2xl">{open ? "✕" : "☰"}</span>
        </button>
      </nav>

      {open && (
        <div className="border-t border-gray-100 px-5 pb-4 md:hidden">
          <ul>
            {links.map((l) => (
              <li key={l.to} onClick={() => setOpen(false)}>
                <NavLink to={l.to} end className={linkClass}>{l.label}</NavLink>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex gap-3">{authButtons}</div>
        </div>
      )}
    </header>
  );
}
