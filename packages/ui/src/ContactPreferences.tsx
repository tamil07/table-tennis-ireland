import { useState } from "react";
import type { AlternateContact, Person } from "@tti/domain";

/** Contact details are private follow-up information, never authentication proof. */
export function ContactPreferences({ person, busy, save }: {
  person: Person; busy: boolean;
  save: (data: Record<string, unknown>) => Promise<boolean>;
}) {
  const [contacts, setContacts] = useState<AlternateContact[]>(person.alternateContacts ?? []);
  const [primary, setPrimary] = useState(person.primaryContact ?? (person.email ? "email" : person.mobile ? "mobile" : person.alternateContacts?.[0]?.id ?? ""));
  return <details className="ops-form">
    <summary>Contact preferences for {person.name}</summary>
    <form onSubmit={(event) => { event.preventDefault(); void save({ player: person.id, contacts, primary }); }}>
      <p>Preferred contact is for manual follow-up. Automated email goes to the verified account or eligible guardian. Alternate details are unverified and do not change sign-in. Mobile numbers include + and the country code.</p>
      {contacts.map((contact, index) => <fieldset key={contact.id}>
        <legend>Alternate contact {index + 1}</legend>
        <label>Contact label<input required maxLength={80} value={contact.label} onChange={(e) => setContacts(contacts.map((row) => row.id === contact.id ? { ...row, label: e.target.value } : row))} /></label>
        <label>Contact method<select aria-label="Contact method" value={contact.kind} onChange={(e) => setContacts(contacts.map((row) => row.id === contact.id ? { ...row, kind: e.target.value as "email" | "mobile" } : row))}><option value="email">Email</option><option value="mobile">Mobile</option></select></label>
        <label>Contact value<input required maxLength={254} type={contact.kind === "email" ? "email" : "tel"} value={contact.value} onChange={(e) => setContacts(contacts.map((row) => row.id === contact.id ? { ...row, value: e.target.value } : row))} /></label>
        <button type="button" disabled={busy} onClick={() => { setContacts(contacts.filter((row) => row.id !== contact.id)); if (primary === contact.id) setPrimary(""); }}>Remove alternate contact {index + 1}</button>
      </fieldset>)}
      <button type="button" disabled={busy || contacts.length >= 5} onClick={() => setContacts([...contacts, { id: crypto.randomUUID(), label: "", kind: "email", value: "" }])}>Add alternate contact</button>
      <label>Preferred contact<select aria-label="Preferred contact" required value={primary} onChange={(e) => setPrimary(e.target.value)}>
        <option value="">Choose a contact</option>
        {person.email && <option value="email">Account email · {person.email}</option>}
        {person.mobile && <option value="mobile">Profile mobile · {person.mobile}</option>}
        {contacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.label || "Alternate contact"} · {contact.value}</option>)}
      </select></label>
      <button disabled={busy}>Save contact preferences</button>
    </form>
  </details>;
}
