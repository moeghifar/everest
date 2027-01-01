// React island: the contact form. Validation, then pending, success and error states.
//
// There is no backend in this template: `send` below only waits and resolves. Replace it
// with a real request. To see the error state, submit an address ending in "@example.invalid".
//
// Without JavaScript the same markup is a plain form: the browser validates the required
// fields and the action opens the visitor's mail client.

import { useStore } from "@nanostores/react";
import { $enquiry, clearEnquiry, describeEnquiry } from "@repo/stores";
import { type SubmitEvent, useEffect, useRef, useState } from "react";
import styles from "./ContactForm.module.css";

type Field = "name" | "email" | "message";
type Errors = Partial<Record<Field, string>>;
type Status = "idle" | "pending" | "success" | "error";

const fields: Field[] = ["name", "email", "message"];

function validate(data: FormData): Errors {
  const value = (field: Field) => String(data.get(field) ?? "").trim();
  const errors: Errors = {};
  if (value("name").length < 2) errors.name = "Enter your name, so we know who to reply to.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value("email")))
    errors.email = "Enter an email address like name@company.com.";
  if (value("message").length < 20)
    errors.message = "Say a little more: where the site is and what you want to build.";
  return errors;
}

// Simulated submit. Swap for `fetch("/api/enquiries", { method: "POST", body: data })`.
function send(data: FormData): Promise<void> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (String(data.get("email")).endsWith("@example.invalid")) reject(new Error("rejected"));
      else resolve();
    }, 900);
  });
}

export default function ContactForm(props: { email: string; topics: string[]; plans: string[] }) {
  // "initial" keeps the first client render equal to the server HTML even when
  // a plan was chosen before this island hydrated; the store value follows at once.
  const enquiry = useStore($enquiry, { ssr: "initial" });
  const [hydrated, setHydrated] = useState(false);
  const [topic, setTopic] = useState(props.topics[0] ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("idle");
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLDivElement>(null);

  useEffect(() => setHydrated(true), []);

  // A plan chosen in the pricing island selects the matching topic here.
  useEffect(() => {
    const match = enquiry && props.topics.find((option) => option.includes(enquiry.plan));
    if (match) setTopic(match);
  }, [enquiry, props.topics]);

  useEffect(() => {
    if (status === "success") done.current?.focus();
  }, [status]);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const found = validate(data);
    setErrors(found);
    const first = fields.find((field) => found[field]);
    if (first) {
      event.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setStatus("pending");
    try {
      await send(data);
      setStatus("success");
      clearEnquiry();
    } catch {
      setStatus("error");
    }
  }

  // Once a field has an error, re-check it as the visitor fixes it.
  function recheck(field: Field) {
    if (!errors[field] || !form.current) return;
    setErrors({ ...errors, [field]: validate(new FormData(form.current))[field] });
  }

  if (status === "success") {
    return (
      <div className={styles.done} ref={done} tabIndex={-1} role="status">
        <h3>Message sent.</h3>
        <p>
          A surveyor will reply within one working day. If the ground is moving right now, call us
          instead.
        </p>
        <button type="button" className="button quiet" onClick={() => setStatus("idle")}>
          Send another message
        </button>
      </div>
    );
  }

  const pending = status === "pending";
  const describe = (field: Field) => (errors[field] ? `${field}-error` : undefined);

  return (
    <form
      ref={form}
      className={styles.form}
      action={`mailto:${props.email}`}
      method="post"
      encType="text/plain"
      noValidate={hydrated}
      onSubmit={submit}
    >
      {enquiry && (
        <p className={styles.chosen}>
          <span>
            From pricing: <strong>{describeEnquiry(enquiry)}</strong>
          </span>
          <button type="button" onClick={clearEnquiry}>
            Remove
          </button>
          <input type="hidden" name="plan" value={describeEnquiry(enquiry)} />
        </p>
      )}

      <div className={styles.pair}>
        <div className={styles.field}>
          <label htmlFor="name">Your name</label>
          <input
            id="name"
            name="name"
            autoComplete="name"
            required
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describe("name")}
            onBlur={() => recheck("name")}
          />
          {errors.name && <p id="name-error">{errors.name}</p>}
        </div>
        <div className={styles.field}>
          <label htmlFor="email">Work email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={describe("email")}
            onBlur={() => recheck("email")}
          />
          {errors.email && <p id="email-error">{errors.email}</p>}
        </div>
      </div>

      <div className={styles.pair}>
        <div className={styles.field}>
          <label htmlFor="company">
            Company <span>optional</span>
          </label>
          <input id="company" name="company" autoComplete="organization" />
        </div>
        <div className={styles.field}>
          <label htmlFor="topic">What is it about?</label>
          <select
            id="topic"
            name="topic"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
          >
            {props.topics.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.field}>
        <label htmlFor="message">Where is the site, and what do you want to build?</label>
        <textarea
          id="message"
          name="message"
          rows={5}
          required
          minLength={20}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={describe("message")}
          onBlur={() => recheck("message")}
        />
        {errors.message && <p id="message-error">{errors.message}</p>}
      </div>

      {status === "error" && (
        <p className={styles.failed} role="alert">
          The message did not go through. Nothing was lost: check your connection and send it again,
          or write to <a href={`mailto:${props.email}`}>{props.email}</a>.
        </p>
      )}

      <button type="submit" className="button l-big" disabled={pending} aria-busy={pending}>
        {pending ? "Sending…" : status === "error" ? "Send it again" : "Send message"}
      </button>
    </form>
  );
}
