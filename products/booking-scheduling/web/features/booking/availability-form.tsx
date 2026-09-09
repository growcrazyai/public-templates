"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { useToast } from "@/components/ui/toast";
import { api, type Availability } from "@/lib/api/client";

const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function AvailabilityForm({ initial }: { initial: Availability }) {
  const [rules, setRules] = useState(initial.rules);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();
  async function save() {
    setSaving(true); setError("");
    try { await api.replaceAvailability({ rules, exceptions: initial.exceptions }); toast({ title: "Availability saved", description: "New slot searches use these weekly hours." }); }
    catch { setError("Availability could not be saved. Your previous hours are still active."); }
    finally { setSaving(false); }
  }
  return (
    <section className="rounded-xl border border-border bg-surface p-5 md:p-7">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-xl font-semibold">Weekly hours</h2><p className="mt-2 text-sm text-muted-foreground">All times use UTC. Exceptions override these hours.</p></div><Button disabled={saving} onClick={() => void save()}><Icon className="size-4" name="save" />{saving ? "Saving hours" : "Save hours"}</Button></div>
      <div className="mt-6 divide-y divide-border border-y border-border">
        {rules.map((rule, index) => (
          <div className="grid gap-3 py-4 sm:grid-cols-[9rem_1fr_1fr] sm:items-center" key={rule.id}>
            <label className="flex items-center gap-3 font-semibold"><input checked={rule.enabled} onChange={(event) => setRules((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, enabled: event.target.checked } : item))} type="checkbox" />{dayNames[rule.dayOfWeek]}</label>
            <input aria-label={`${dayNames[rule.dayOfWeek]} start`} className="control" disabled={!rule.enabled} onChange={(event) => setRules((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, startTime: event.target.value } : item))} type="time" value={rule.startTime} />
            <input aria-label={`${dayNames[rule.dayOfWeek]} end`} className="control" disabled={!rule.enabled} onChange={(event) => setRules((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, endTime: event.target.value } : item))} type="time" value={rule.endTime} />
          </div>
        ))}
      </div>
      <div className="mt-6"><h3 className="font-semibold">Upcoming exceptions</h3><ul className="mt-3 grid gap-2 sm:grid-cols-3">{initial.exceptions.map((item) => <li className="rounded-lg bg-surface-raised p-3 text-sm" key={item.id}><span className="font-semibold">{item.date}</span><span className="mt-1 block text-muted-foreground">{item.closed ? "Closed" : `${item.startTime}–${item.endTime} UTC`}</span></li>)}</ul></div>
      {error ? <p role="alert" className="mt-5 text-sm text-destructive">{error}</p> : null}
    </section>
  );
}
