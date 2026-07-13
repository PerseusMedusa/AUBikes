import { InputHTMLAttributes, TextareaHTMLAttributes, ReactNode } from "react";

const fieldClasses =
  "w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm placeholder:text-gray-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100 transition-colors";

function Label({
  htmlFor,
  hidden,
  children,
}: {
  htmlFor: string;
  hidden?: boolean;
  children: ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={hidden ? "sr-only" : "block text-sm font-medium text-gray-700 mb-1.5"}
    >
      {children}
    </label>
  );
}

export function Input({
  label,
  hideLabel,
  id,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hideLabel?: boolean;
  id: string;
}) {
  return (
    <div>
      <Label htmlFor={id} hidden={hideLabel}>
        {label}
      </Label>
      <input id={id} className={`${fieldClasses} ${className}`} {...props} />
    </div>
  );
}

export function Textarea({
  label,
  hideLabel,
  id,
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  hideLabel?: boolean;
  id: string;
}) {
  return (
    <div>
      <Label htmlFor={id} hidden={hideLabel}>
        {label}
      </Label>
      <textarea id={id} className={`${fieldClasses} resize-none ${className}`} {...props} />
    </div>
  );
}

export function FieldError({ children }: { children: ReactNode }) {
  return (
    <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
      {children}
    </p>
  );
}
