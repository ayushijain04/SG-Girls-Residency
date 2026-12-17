import { useState } from "react";

// Password field with a Show / Hide button
export default function PasswordInput({ id, ...props }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        className="field pr-16"
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 px-4 text-sm font-medium text-plum hover:text-rose"
      >
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  );
}
