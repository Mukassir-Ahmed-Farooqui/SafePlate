import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SearchForm({ placeholder, label, defaultValue, action = "/restaurants" }: { placeholder: string; label: string; defaultValue?: string; action?: string }) {
  return (
    <form role="search" action={action} className="flex w-full max-w-xl gap-2">
      <label htmlFor="q" className="sr-only">{placeholder}</label>
      <Input id="q" name="q" type="search" placeholder={placeholder} defaultValue={defaultValue} maxLength={80} autoComplete="off" />
      <Button type="submit"><Search aria-hidden />{label}</Button>
    </form>
  );
}
