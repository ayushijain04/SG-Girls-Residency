import { PG } from "../config.js";
import Logo from "./Logo.jsx";

// Logo together with the PG name written in text (the name comes from config.js).
// layout "inline": name beside the logo (navbar). layout "stacked": name under the logo (login pages).
export default function Brand({ size = "h-12", layout = "inline" }) {
  if (layout === "stacked") {
    return (
      <span className="flex flex-col items-center gap-1">
        <Logo className={size} alt="" />
        <span className="font-display text-lg font-bold text-plum">{PG.name}</span>
      </span>
    );
  }
  return (
    <span className="flex items-center gap-2">
      <Logo className={size} alt="" />
      <span className="max-w-[8.5rem] font-display text-base font-bold leading-tight text-plum md:max-w-none md:text-2xl">
        {PG.name}
      </span>
    </span>
  );
}
