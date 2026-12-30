import { joinSteps } from "@/data/content";
import { ItemTitle } from "./ui";

export function JoinPath({ detailed }: { detailed?: boolean }) {
  return (
    <ol>
      {joinSteps.map((step, i) => (
        <li key={step.title} className="group relative pb-11 pl-9.5 last:pb-0">
          <span aria-hidden className="absolute top-5 bottom-0 left-1.5 w-0.5 bg-gold group-last:hidden" />
          <span aria-hidden className={`absolute top-1.5 left-0 size-3.5 rounded-full border-2 border-gold ${i === joinSteps.length - 1 ? "bg-gold" : ""}`} />
          <ItemTitle>{step.title}</ItemTitle>
          {detailed && <p className="mt-2 leading-normal text-slate">{step.text}</p>}
        </li>
      ))}
    </ol>
  );
}
