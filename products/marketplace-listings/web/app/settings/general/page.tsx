"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

const initialName = "Second Shelf";

export default function GeneralSettingsPage() {
  const [name, setName] = useState(initialName);
  const [savedName, setSavedName] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const dirty = name !== savedName;

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save() {
    setSaving(true);
    await new Promise((resolve) => window.setTimeout(resolve, 350));
    setSavedName(name);
    setSaving(false);
    toast({ title: "Settings saved", description: "The marketplace name has been updated for this session." });
  }

  return (
    <section className="rounded-xl border border-border bg-surface p-5 md:p-7">
      <h2 className="text-xl font-semibold">General</h2>
      <p className="mt-2 text-sm text-muted-foreground">Use a recognizable name in the application shell.</p>
      <div className="mt-6 field-stack">
        <label htmlFor="marketplace-name">Marketplace name</label>
        <Input id="marketplace-name" maxLength={80} onChange={(event) => setName(event.target.value)} value={name} />
        <p className="field-help">Visible only in this seeded demonstration.</p>
      </div>
      <div className="mt-7 flex flex-wrap items-center gap-3">
        <Button disabled={!dirty || saving || !name.trim()} onClick={() => void save()}><Icon className="size-4" name="save" />{saving ? "Saving settings" : "Save changes"}</Button>
        <Button disabled={!dirty || saving} onClick={() => setName(savedName)} variant="secondary">Cancel</Button>
        <span aria-live="polite" className="text-sm text-muted-foreground">{dirty ? "Unsaved changes" : "All changes saved"}</span>
      </div>
    </section>
  );
}
