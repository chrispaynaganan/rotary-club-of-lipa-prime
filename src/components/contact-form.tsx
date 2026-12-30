"use client";

import { useSearchParams } from "next/navigation";
import { contactTopics } from "@/data/content";
import { EmailForm } from "./email-form";

/** Preselects the topic when a link says what the visitor came for, for example /contact?about=project. */
export function ContactForm() {
  const about = useSearchParams().get("about");
  const topic = contactTopics.find((t) => t.id === about)?.label;
  return (
    <EmailForm
      key={topic}
      subject={topic ? `Website message: ${topic}` : "Website message"}
      button="Write to the club"
      fields={[
        { name: "name", label: "Name", autoComplete: "name" },
        { name: "email", label: "Email address", type: "email", autoComplete: "email" },
        { name: "topic", label: "What is this about?", type: "select", options: contactTopics, value: topic },
        { name: "message", label: "Message", type: "textarea" },
      ]}
    />
  );
}
