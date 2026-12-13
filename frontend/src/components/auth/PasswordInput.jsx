import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/**
 * Password field with a visibility toggle. Keeps autoComplete and every
 * pass-through prop on the input itself.
 */
export default function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
  autoComplete = "current-password",
  className = "",
  ...rest
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={[
          "h-11 w-full rounded-md border border-line bg-surface-muted px-3 pr-10 text-[14px] text-ink",
          "outline-none transition-[border-color,background-color,box-shadow] duration-150",
          "placeholder:text-ink-faint focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/15",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...rest}
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-ink-faint transition-colors hover:bg-surface-sunken hover:text-ink"
      >
        {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
      </button>
    </div>
  );
}
