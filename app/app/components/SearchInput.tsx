import type { ComponentPropsWithoutRef } from "react";

type SearchInputProps = Omit<ComponentPropsWithoutRef<"input">, "type"> & {
  label: string;
};

export function SearchInput({ label, ...inputProps }: SearchInputProps) {
  return (
    <label className="min-w-0 flex-1 space-y-1.5 text-sm text-neutral-300">
      <span className="block">{label}</span>
      <input {...inputProps} type="search" />
    </label>
  );
}
