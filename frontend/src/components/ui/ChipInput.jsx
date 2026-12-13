import { useState } from "react";
import { Plus } from "lucide-react";
import toast from "react-hot-toast";
import Chip from "./Chip";
import { Field, TextInput } from "./Field";

/**
 * Tag entry used by Settings and onboarding: enter-to-add, duplicate guard,
 * optional suggestion chips, removable values.
 */
export default function ChipInput({
  label,
  description,
  items = [],
  setItems,
  placeholder,
  suggestions = [],
  max = 15,
  id,
  disabled = false,
  error,
  counter,
  onBlur,
}) {
  const [value, setValue] = useState("");

  const addItem = (candidate) => {
    if (disabled) return;
    const clean = (candidate || "").trim();
    if (!clean) return;
    if (items.some((item) => item.toLowerCase() === clean.toLowerCase())) {
      toast.error("Already added.");
      return;
    }
    if (items.length >= max) {
      toast.error(`Maximum ${max} items allowed.`);
      return;
    }
    setItems([...items, clean]);
    setValue("");
  };

  const removeItem = (item) => {
    if (disabled) return;
    setItems(items.filter((entry) => entry !== item));
  };

  // Only reference the Field message paragraph when it will actually render
  // (error wins over hint in Field), avoiding a dangling aria-describedby.
  const messageId = id && (error || description) ? `${id}-message` : undefined;

  return (
    <div>
      <Field
        label={label}
        htmlFor={id}
        hint={description}
        error={error}
        counter={counter}
      >
        <div className="flex gap-2">
          <TextInput
            id={id}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addItem(value);
              }
            }}
            placeholder={placeholder}
            className="flex-1"
            disabled={disabled}
            onBlur={onBlur}
            aria-invalid={error ? true : undefined}
            aria-describedby={messageId}
          />
          <button
            type="button"
            disabled={disabled}
            onClick={() => addItem(value)}
            aria-label={`Add ${label || "item"}`}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand transition-colors hover:bg-brand hover:text-ink-inverse disabled:pointer-events-none disabled:opacity-50"
          >
            <Plus size={17} aria-hidden="true" />
          </button>
        </div>
      </Field>

      {suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {suggestions.map((suggestion) => {
            const selected = items.some(
              (item) => item.toLowerCase() === suggestion.toLowerCase(),
            );
            return (
              <Chip
                key={suggestion}
                tone={selected ? "brand" : "quiet"}
                size="sm"
                onClick={selected || disabled ? undefined : () => addItem(suggestion)}
                disabled={disabled}
                className={selected ? "opacity-70" : ""}
              >
                {suggestion}
              </Chip>
            );
          })}
        </div>
      )}

      {items.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {items.map((item) => (
            <Chip
              key={item}
              tone="brand"
              size="md"
              title={item}
              onRemove={() => removeItem(item)}
              disabled={disabled}
            >
              {item}
            </Chip>
          ))}
        </div>
      )}
    </div>
  );
}
