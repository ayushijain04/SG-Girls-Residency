import { PG } from "../config.js";

// The PG logo (client/public/logo.png). Set the size with a height class, e.g. "h-12".
// Pass alt="" when the PG name is already written next to it as text.
export default function Logo({ className = "h-12", alt = PG.name }) {
  return <img src="/logo.png" alt={alt} width="900" height="371" className={`w-auto ${className}`} />;
}
