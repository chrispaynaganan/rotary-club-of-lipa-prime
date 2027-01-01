import Image from "next/image";
import { Suspense, type CSSProperties, type ElementType, type ReactNode } from "react";
import type { Content } from "@/content/defaults";
import { isDark, kinds, type Button, type Page, type Picture, type Section } from "@/content/sections";
import { longDate, scheduleText } from "@/lib/dates";
import { MembershipCard, NewsList, newestFirst, ProjectItem } from "./blocks";
import { CalendarButton, ClubCalendar, type CalendarInfo } from "./calendar";
import { ContactForm } from "./contact-form";
import { EmailForm } from "./email-form";
import { HomeHero } from "./home-hero";
import { NewsFilter } from "./news-filter";
import { Txt, type Edit } from "./text";
import { buttonClass, SmartLink, TextLink, wrap } from "./ui";

/** Everything a section can draw from besides its own settings. */
export type Site = Content & { calendar: CalendarInfo };

type Props = {
  section: Section;
  site: Site;
  path: string;
  /** Sits at the top of the page, so a photo may reach behind the menu bar. */
  first?: boolean;
  /** Carries the page's main heading. */
  main?: boolean;
  edit?: Edit;
};

const titleSizes: Record<string, string> = { s: "text-2xl tracking-tight", m: "text-section", l: "text-title", xl: "text-home" };
const textSizes: Record<string, string> = { s: "text-sm leading-normal", m: "text-base leading-normal", l: "text-lg leading-relaxed" };
const widths: Record<string, string> = { wide: wrap, medium: "mx-auto w-full max-w-270 px-5 md:px-10", narrow: "mx-auto w-full max-w-190 px-5 md:px-10" };
const shapes: Record<string, string> = { wide: "aspect-video", photo: "aspect-4/3", square: "aspect-square", tall: "aspect-4/5", natural: "aspect-4/3" };
const columns: Record<number, string> = { 1: "", 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" };

/* Parts */

/** A blank line starts a new paragraph. While typing, the same text is one box. */
function Body({ edit, at = "text", value, className = "" }: { edit?: Edit; at?: string; value: string; className?: string }) {
  if (edit?.typing === at || (!value.trim() && edit)) return <Txt edit={edit} at={at} value={value} as="div" multi className={className} hint="Add text" />;
  const parts = value.split(/\n\s*\n/).filter((part) => part.trim());
  if (!parts.length) return null;
  return (
    <div data-at={edit ? at : undefined} className={`space-y-6 ${className}`}>
      {parts.map((part, i) => (
        <p key={i} className="whitespace-pre-line">
          {part.trim()}
        </p>
      ))}
    </div>
  );
}

const position = (photo: Picture): CSSProperties => ({ objectPosition: `${photo.x ?? 50}% ${photo.focus}%` });

function Pic({ edit, at = "photo", photo, sizes, className = "", round = 0, first }: { edit?: Edit; at?: string; photo: Picture; sizes: string; className?: string; round?: number; first?: boolean }) {
  if (!photo.src && !edit) return null;
  return (
    <div
      data-at={edit ? at : undefined}
      style={{ borderRadius: round }}
      className={`squircle relative overflow-hidden ${className} ${photo.src ? "" : "grid place-items-center bg-ink/8 p-4 text-center font-sans text-sm text-muted"}`}
    >
      {photo.src ? <Image src={photo.src} alt={photo.alt} fill preload={first} sizes={sizes} style={position(photo)} className="object-cover" /> : "Choose a photo, or drop one here"}
    </div>
  );
}

function Buttons({ edit, items, site, center }: { edit?: Edit; items: Button[]; site: Site; center?: boolean }) {
  if (!items.length) return null;
  return (
    <div className={`flex flex-wrap gap-3 ${center ? "justify-center" : ""}`}>
      {items.map((button, i) => {
        const look = button.look as "gold" | "line" | "text";
        if (edit)
          return (
            <span key={i} data-at={`buttons.${i}`} className={buttonClass(look)}>
              <Txt edit={edit} at={`buttons.${i}.label`} value={button.label || (edit.typing === `buttons.${i}.label` ? "" : "Button")} as="span" />
            </span>
          );
        if (!button.label || !button.href) return null;
        if (button.href === "calendar:") return <CalendarButton key={i} label={button.label} variant={look} {...site.calendar} />;
        return (
          <SmartLink key={i} href={button.href} className={buttonClass(look)}>
            {button.label}
          </SmartLink>
        );
      })}
    </div>
  );
}

function Title({ section, edit, as, className = "" }: { section: Section; edit?: Edit; as: ElementType; className?: string }) {
  return (
    <Txt
      edit={edit}
      at="title"
      value={section.title}
      as={as}
      multi
      hint="Add a heading"
      className={`font-sans font-semibold ${titleSizes[section.titleSize]} ${section.titleSize === "s" || section.titleSize === "m" ? "max-w-160" : "max-w-220"} ${className}`}
    />
  );
}

/** Heading, text and buttons above a section's content: stacked, or side by side on wide screens. */
function Head({ section, edit, as, site, gap = "mb-10 lg:mb-14" }: { section: Section; edit?: Edit; as: ElementType; site: Site; gap?: string }) {
  const { title, text, buttons } = section;
  if (!title && !text && !buttons.length && !edit?.selected) return null;
  const center = section.align === "center";
  const side = section.head === "side" && !center;
  return (
    <div className={`grid gap-6 ${gap} ${side ? "lg:grid-cols-[1fr_32.25rem] lg:gap-8" : ""} ${center ? "justify-items-center text-center" : ""}`}>
      <Title section={section} edit={edit} as={as} />
      {(text || buttons.length > 0 || edit?.selected) && (
        <div className={`flex flex-col gap-6 ${center ? "items-center" : "items-start"}`}>
          <Body edit={edit} value={text} className="max-w-150 leading-normal" />
          <Buttons edit={edit} items={buttons} site={site} center={center} />
        </div>
      )}
    </div>
  );
}

/** Two sides whose widths and order can be changed. On small screens the heading side comes first, unless the content is more useful there. */
function Sides({ section, left, contentFirst, children }: { section: Section; left: ReactNode; contentFirst?: boolean; children: ReactNode }) {
  return (
    <div className="two-sides grid gap-12 lg:gap-15" style={{ "--split": section.flip ? 100 - section.split : section.split } as CSSProperties}>
      <div className={`flex min-w-0 flex-col items-start gap-7 ${contentFirst ? "order-2" : section.flip ? "lg:order-2" : ""}`}>{left}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function SideHead({ section, edit, as, site, children }: { section: Section; edit?: Edit; as: ElementType; site: Site; children?: ReactNode }) {
  return (
    <>
      <Title section={section} edit={edit} as={as} />
      <Body edit={edit} value={section.text} className="max-w-135 leading-normal" />
      <Txt edit={edit && section.type === "steps" ? edit : undefined} at="note" value={section.note} className="max-w-135 text-sm leading-normal text-muted" hint="Add a small note" />
      {children}
      <Buttons edit={edit} items={section.buttons} site={site} />
    </>
  );
}

/** Rows split by hairlines. The narrow kind sits beside a heading. */
function List({ section, edit, narrow }: { section: Section; edit?: Edit; narrow?: boolean }) {
  if (!section.items.length) return null;
  return (
    <ul className="border-b border-line">
      {section.items.map((item, i) => (
        <li
          key={i}
          data-at={edit ? `items.${i}` : undefined}
          className={`grid items-baseline gap-x-8 gap-y-2 border-t border-line py-6 ${narrow ? "sm:grid-cols-[10.5rem_1fr]" : "md:grid-cols-[14rem_1fr_auto] xl:grid-cols-[25.5rem_1fr_auto]"}`}
        >
          <Txt edit={edit} at={`items.${i}.title`} value={item.title} as="h3" hint="Name" className={`font-sans font-medium tracking-tight text-label ${narrow ? "text-base" : "text-xl"}`} />
          <Body edit={edit} at={`items.${i}.text`} value={item.text} className="leading-normal text-muted" />
          <ItemLink edit={edit} item={item} i={i} path="" />
        </li>
      ))}
    </ul>
  );
}

function ItemLink({ edit, item, i, path }: { edit?: Edit; item: Section["items"][number]; i: number; path: string }) {
  if (!item.label || !item.href) return null;
  if (edit) return <Txt edit={edit} at={`items.${i}.label`} value={item.label} as="span" className="font-sans text-sm font-medium underline decoration-ink/35 underline-offset-4" />;
  return <TextLink href={path && item.href.startsWith(`${path}#`) ? item.href.slice(path.length) : item.href}>{item.label}</TextLink>;
}

function Steps({ section, edit }: { section: Section; edit?: Edit }) {
  return (
    <ol className="xl:pl-10">
      {section.items.map((item, i) => (
        <li key={i} data-at={edit ? `items.${i}` : undefined} className="group relative pb-11 pl-9.5 last:pb-0">
          <span aria-hidden className="absolute top-5 bottom-0 left-1.5 w-0.5 bg-action group-last:hidden" />
          <span aria-hidden className={`absolute top-1.5 left-0 size-3.5 rounded-full border-2 border-action ${i === section.items.length - 1 ? "bg-action" : ""}`} />
          <Txt edit={edit} at={`items.${i}.title`} value={item.title} as="h3" hint="Step" className="font-sans text-xl font-medium tracking-tight" />
          {section.detail && <Body edit={edit} at={`items.${i}.text`} value={item.text} className="mt-2 leading-normal text-muted" />}
        </li>
      ))}
    </ol>
  );
}

/** Label and value rows that come from Club details or a project, not from the section. */
function Facts({ items }: { items: { title: string; text: ReactNode }[] }) {
  return (
    <dl className="border-b border-line">
      {items.map((item) => (
        <div key={item.title} className="grid items-baseline gap-x-8 gap-y-2 border-t border-line py-6 sm:grid-cols-[10.5rem_1fr]">
          <dt className="font-sans font-medium tracking-tight text-label">{item.title}</dt>
          <dd className="leading-normal text-muted">{item.text}</dd>
        </div>
      ))}
    </dl>
  );
}

function Meeting({ site }: { site: Site }) {
  const { city, province, meeting } = site.settings;
  const place = meeting.address ? `${meeting.address}, ${city}` : `${city}, ${province}`;
  return (
    <Facts
      items={[
        { title: "Regular meeting", text: meeting.weekday ? scheduleText(meeting) : `${scheduleText(meeting)}. Ask us for the exact date before you come.` },
        { title: "Venue", text: meeting.venue },
        {
          title: "Location",
          text: meeting.address ? (
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${meeting.venue}, ${place}`)}`} className="underline underline-offset-4">
              {place}
            </a>
          ) : (
            place
          ),
        },
        { title: "Guests", text: meeting.guests },
      ]}
    />
  );
}

function ClubForm({ section, site }: { section: Section; site: Site }) {
  const person = [
    { name: "name", label: "Name", autoComplete: "name" },
    { name: "email", label: "Email address", type: "email" as const, autoComplete: "email" },
  ];
  if (section.form === "contact")
    return (
      <div className="min-h-120">
        <Suspense>
          <ContactForm to={site.settings.email} topics={site.contact.topics} />
        </Suspense>
      </div>
    );
  if (section.form === "volunteer")
    return (
      <EmailForm to={site.settings.email} subject="I would like to volunteer" button="Offer to volunteer" fields={[...person, { name: "help", label: "How would you like to help?", type: "textarea", optional: true }]} />
    );
  return (
    <EmailForm
      to={site.settings.email}
      subject="I would like to visit a meeting"
      button="Write my RSVP"
      fields={[
        ...person,
        { name: "people", label: "How many people?", type: "number", value: "1" },
        { name: "club", label: "Your Rotary club, if any", optional: true },
        { name: "message", label: "Anything we should know?", type: "textarea", optional: true },
      ]}
    />
  );
}

/* Openings */

/** A page opening: over a photo when there is one, plain otherwise. */
function Opening({ section, site, edit, first, intro, as }: Props & { intro: string; as: ElementType }) {
  const { photo } = section;
  const center = section.align === "center";
  const at = section.type === "leadProject" ? "note" : "text";
  const words = (
    <div className={center ? "flex flex-col items-center text-center" : ""}>
      <Title section={section.titleSize === "m" ? { ...section, titleSize: "l" } : section} edit={edit} as={as} />
      <Body edit={edit} at={at} value={intro} className="mt-6 max-w-150 text-lg leading-normal" />
      {section.type === "hero" && section.buttons.length > 0 && (
        <div className="mt-8">
          <Buttons edit={edit} items={section.buttons} site={site} center={center} />
        </div>
      )}
    </div>
  );
  if (!photo.src) return <div className={wrap}>{words}</div>;
  return (
    <div className={`on-dark tone-dark relative isolate overflow-hidden bg-navy text-white ${first ? "-mt-17 lg:-mt-20" : ""}`}>
      <div data-at={edit ? "photo" : undefined} className="absolute inset-0 -z-10">
        <Image src={photo.src} alt="" fill preload={first} sizes="100vw" style={position(photo)} className="object-cover" />
        <div className="photo-shade absolute inset-0" style={{ opacity: section.shade / 100 }} />
      </div>
      <div className={`${wrap} opening-height flex flex-col justify-end pt-36 pb-10 lg:pb-14`} style={{ "--height": section.height } as CSSProperties}>
        {words}
      </div>
    </div>
  );
}

/* One section */

function Inside({ section, site, path, first, main, edit }: Props) {
  const as: ElementType = main ? "h1" : "h2";
  const { items } = section;
  const head = { section, edit, as, site };
  const center = section.align === "center";

  switch (section.type) {
    case "hero":
      return <Opening section={section} site={site} edit={edit} first={first} path={path} as={as} intro={section.text} />;

    case "slideshow":
      return (
        <HomeHero section={section} first={first} as={as} edit={edit} title={<Title section={section} edit={edit} as={as} />} text={<Body edit={edit} value={section.text} className="mt-6 max-w-170 leading-normal" />} />
      );

    case "banner":
      return (
        <div className={`flex flex-col gap-7 ${center ? "items-center text-center" : "items-start"}`}>
          <Title section={section} edit={edit} as={as} />
          <Body edit={edit} value={section.text} className={`max-w-150 ${textSizes[section.textSize]}`} />
          <Buttons edit={edit} items={section.buttons} site={site} center={center} />
        </div>
      );

    case "text":
      return (
        <div className={section.card ? "grid items-start gap-12 lg:grid-cols-2 lg:gap-15" : ""}>
          <div className={`flex max-w-prose flex-col gap-8 ${center ? "mx-auto items-center text-center" : "items-start"}`}>
            <Title section={section} edit={edit} as={as} />
            <Body edit={edit} value={section.text} className={textSizes[section.textSize]} />
            <Buttons edit={edit} items={section.buttons} site={site} center={center} />
          </div>
          {section.card && <MembershipCard />}
        </div>
      );

    case "story":
      return (
        <Sides
          section={section}
          left={
            <>
              <Title section={section} edit={edit} as={as} />
              <Buttons edit={edit} items={section.buttons} site={site} />
            </>
          }
        >
          <Body edit={edit} value={section.text} className={`max-w-prose ${textSizes[section.textSize]}`} />
        </Sides>
      );

    case "quote":
      return (
        <figure className={`flex flex-col gap-8 ${center ? "items-center text-center" : "items-start"}`}>
          <blockquote>
            <Txt
              edit={edit}
              at="text"
              value={section.text}
              multi
              hint="Add the quotation"
              className={`max-w-220 font-serif ${{ s: "text-xl leading-normal", m: "text-2xl leading-snug", l: "text-3xl leading-snug", xl: "text-4xl leading-tight" }[section.titleSize]}`}
            />
          </blockquote>
          <figcaption className="flex items-center gap-4">
            {section.photo.src && <Pic edit={edit} photo={section.photo} sizes="64px" round={32} className="size-16 shrink-0" />}
            <Txt edit={edit} at="note" value={section.note} as="span" multi hint="Add a name" className="font-sans text-sm font-medium" />
          </figcaption>
        </figure>
      );

    case "letter": {
      const portrait = section.photo.src || edit?.selected;
      const words = (
        <div className="max-w-prose">
          <Body edit={edit} value={section.text} className={textSizes[section.textSize]} />
          <Txt edit={edit} at="note" value={section.note} multi hint="Add a name and role" className="mt-8 font-sans font-medium" />
          {section.buttons.length > 0 && (
            <div className="mt-8">
              <Buttons edit={edit} items={section.buttons} site={site} />
            </div>
          )}
        </div>
      );
      if (!portrait) return words;
      return (
        <Sides section={section} left={<Pic edit={edit} photo={section.photo} round={section.round} sizes="(min-width: 64rem) 35vw, 100vw" className="aspect-4/5 w-full max-w-110" />}>
          {words}
        </Sides>
      );
    }

    case "media":
      return (
        <Sides
          section={section}
          left={
            <div className="flex h-full flex-col items-start justify-between gap-8">
              <Title section={section} edit={edit} as={as} />
              <div className="flex flex-col items-start gap-6">
                <Body edit={edit} value={section.text} className={textSizes[section.textSize]} />
                <Buttons edit={edit} items={section.buttons} site={site} />
              </div>
            </div>
          }
        >
          <Pic edit={edit} photo={section.photo} round={section.round} sizes="(min-width: 64rem) 55vw, 100vw" className="photo-height max-lg:aspect-4/3" />
        </Sides>
      );

    case "picture":
      return (
        <figure>
          <Pic edit={edit} photo={section.photo} round={section.round} sizes="100vw" className="photo-height max-lg:aspect-4/3" />
          <Txt edit={edit} at="note" value={section.note} as="figcaption" hint="Add a caption" className="mt-4 text-sm text-muted" />
        </figure>
      );

    case "gallery":
      return (
        <>
          <Head {...head} />
          <ul className={`grid ${columns[section.columns]}`} style={{ gap: section.gap }}>
            {items.map((item, i) => (
              <li key={i} data-at={edit ? `items.${i}` : undefined}>
                <Pic edit={edit} at={`items.${i}.photo`} photo={item.photo} round={section.round} sizes={`(min-width: 48rem) ${Math.round(100 / section.columns)}vw, 100vw`} className={shapes[section.shape]} />
                <Txt edit={edit} at={`items.${i}.title`} value={item.title} hint="Add a caption" className="mt-3 text-sm leading-normal text-muted" />
              </li>
            ))}
          </ul>
        </>
      );

    case "columns":
      return (
        <>
          <Head {...head} />
          <ul className={`grid ${columns[section.columns]}`} style={{ gap: section.gap }}>
            {items.map((item, i) => (
              <li key={i} data-at={edit ? `items.${i}` : undefined} className={`${section.lines ? "border-t border-line pt-6" : ""} ${center ? "text-center" : ""}`}>
                <Txt edit={edit} at={`items.${i}.title`} value={item.title} as="h3" hint="Name" className="font-sans text-xl font-medium tracking-tight" />
                <Body edit={edit} at={`items.${i}.text`} value={item.text} className={`mt-2 max-w-125 leading-normal text-muted ${section.columns > 2 ? "text-sm" : ""} ${center ? "mx-auto" : ""}`} />
                {item.label && item.href && (
                  <div className="mt-3">
                    <ItemLink edit={edit} item={item} i={i} path={path} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      );

    case "icons":
      return (
        <>
          {(section.title || edit?.selected) && (
            <div className="mb-10">
              <Title section={section} edit={edit} as={as} />
            </div>
          )}
          <ul className={`grid ${columns[section.columns]}`} style={{ gap: section.gap }}>
            {items.map((item, i) => (
              <li key={i} data-at={edit ? `items.${i}` : undefined}>
                {item.icon && <Image src={`/icons/${item.icon}.svg`} alt="" width={30} height={30} unoptimized className={isDark(section.tone) ? "brightness-0 invert" : section.tone === "gold" ? "brightness-0" : ""} />}
                <Txt edit={edit} at={`items.${i}.title`} value={item.title} as="h3" hint="Name" className="mt-5" />
                <Body edit={edit} at={`items.${i}.text`} value={item.text} className="mt-2 max-w-82 text-sm leading-snug text-muted" />
              </li>
            ))}
          </ul>
          <Txt edit={edit} at="note" value={section.note} hint="Add a small note" className="mt-9 text-xs text-muted italic" />
        </>
      );

    case "rows":
      return (
        <>
          <Head {...head} gap="mb-10" />
          <List section={section} edit={edit} />
        </>
      );

    case "details":
      return (
        <Sides section={section} left={<SideHead {...head} />}>
          <List narrow section={section} edit={edit} />
        </Sides>
      );

    case "steps":
      return (
        <Sides section={section} left={<SideHead {...head} />}>
          <Steps section={section} edit={edit} />
        </Sides>
      );

    case "meeting":
      return (
        <Sides section={section} left={<SideHead {...head} />}>
          <Meeting site={site} />
        </Sides>
      );

    case "calendar":
      return (
        <>
          <Head {...head} gap="mb-10" />
          <div data-still={edit ? "" : undefined}>
            <ClubCalendar {...site.calendar} />
          </div>
        </>
      );

    case "projects": {
      const list = site.projects.items.slice(0, section.count || undefined);
      return (
        <>
          <Head {...head} />
          <div className={`grid gap-x-8 gap-y-12 ${section.head === "side" && section.columns === 2 ? "lg:grid-cols-[1fr_32.25rem]" : columns[section.columns]}`}>
            {list.map((project) => (
              <ProjectItem key={project.slug} project={project} height={section.height} round={section.round} sizes={`(min-width: 64rem) ${Math.round(110 / section.columns)}vw, 100vw`} />
            ))}
          </div>
          {!list.length && <p className="border-y border-line py-6">New projects will appear here.</p>}
        </>
      );
    }

    case "news": {
      const all = newestFirst(site.news.items).filter((item) => path !== `/news/${item.slug}`);
      const list = all.slice(0, section.count || undefined);
      if (!list.length) return edit ? <p className="border-y border-line py-6">Stories will appear here once you publish them.</p> : null;
      const names = ["", ...new Set(list.map((item) => item.category).filter(Boolean))];
      return (
        <>
          <Head {...head} />
          {section.filter && !edit ? (
            <Suspense fallback={<NewsList items={list} />}>
              <NewsFilter path={path} groups={names.map((name) => ({ name, list: <NewsList items={list.filter((item) => !name || item.category === name)} /> }))} />
            </Suspense>
          ) : (
            <NewsList items={list} />
          )}
        </>
      );
    }

    case "officers":
      return (
        <>
          <Head {...head} />
          <ul className={`grid gap-x-8 ${columns[section.columns]}`}>
            {site.officers.list.map((officer, i) => (
              <li key={i} className="flex gap-5 border-t border-line py-6">
                {officer.photo.src && <Pic photo={officer.photo} sizes="96px" round={section.round} className="size-24 shrink-0" />}
                <div>
                  <h3 className="font-sans text-xl font-medium tracking-tight">{officer.role}</h3>
                  <p className={officer.name ? "mt-1" : "mt-1 text-muted italic"}>{officer.name || "Name to be confirmed"}</p>
                  <p className="mt-2 text-sm leading-normal text-muted">{officer.helps}</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      );

    case "partners":
      return (
        <Sides section={section} left={<SideHead {...head} />}>
          {site.partners.list.length ? (
            <ul className="border-b border-line">
              {site.partners.list.map((partner, i) => (
                <li key={i} className="border-t border-line py-6">
                  <h3 className="font-sans text-xl font-medium tracking-tight">
                    {partner.href ? (
                      <SmartLink href={partner.href} className="underline decoration-ink/35 underline-offset-4">
                        {partner.name}
                      </SmartLink>
                    ) : (
                      partner.name
                    )}
                  </h3>
                  <p className="mt-2 leading-normal text-muted">{partner.text}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="border-y border-line py-6 leading-normal">We’re confirming the names of our partners before we list them here. If your group has worked with us, let us know how you would like to be named.</p>
          )}
        </Sides>
      );

    case "form": {
      const { settings } = site;
      return (
        <Sides
          section={section}
          contentFirst={section.flip}
          left={
            <>
              <Title section={section} edit={edit} as={as} />
              <Body edit={edit} value={section.text} className="max-w-135 leading-normal" />
              {section.form === "contact" && (
                <div className="w-full">
                  <Facts
                    items={[
                      {
                        title: "Email",
                        text: (
                          <a href={`mailto:${settings.email}`} className="break-words text-ink underline decoration-ink/35 underline-offset-4">
                            {settings.email}
                          </a>
                        ),
                      },
                      { title: "Meetings", text: scheduleText(settings.meeting) },
                      { title: "Venue", text: settings.meeting.venue },
                      { title: "Visiting?", text: <TextLink href="/events#rsvp">Send an RSVP</TextLink> },
                    ]}
                  />
                </div>
              )}
              {items.length > 0 && (
                <div className="w-full">
                  <List narrow section={section} edit={edit} />
                </div>
              )}
            </>
          }
        >
          <ClubForm section={section} site={site} />
        </Sides>
      );
    }

    case "card":
      return (
        <Sides
          section={{ ...section, flip: !section.flip }}
          contentFirst
          left={
            <SideHead {...head}>
              <div className="w-full">
                <List narrow section={section} edit={edit} />
              </div>
            </SideHead>
          }
        >
          <MembershipCard />
        </Sides>
      );

    case "leadStory":
      return (
        <div className={wrap}>
          <Title section={section.titleSize === "m" ? { ...section, titleSize: "l" } : section} edit={edit} as={as} />
          <p data-at={edit ? "date" : undefined} className="mt-6 text-muted">
            {[section.category, longDate(section.date)].filter(Boolean).join(", ") || (edit && "Add a category and date")}
          </p>
          {(section.photo.src || edit?.selected) && <Pic edit={edit} first photo={section.photo} round={section.round} sizes="(min-width: 94.5rem) 1392px, 100vw" className="photo-height mt-10 max-lg:aspect-4/3" />}
          <Body edit={edit} value={section.text} className={`mt-10 max-w-prose ${textSizes[section.textSize]}`} />
        </div>
      );

    case "leadProject":
      return (
        <>
          <div className={section.photo.src ? "" : "pt-18 lg:pt-28"}>
            <Opening section={section} site={site} edit={edit} first={first} path={path} as={as} intro={section.note} />
          </div>
          <div className={`${wrap} ${section.photo.src ? "pt-18 lg:pt-27" : "pt-12 lg:pt-16"} grid gap-12 pb-18 lg:grid-cols-[35fr_32fr] lg:gap-15 lg:pb-27`}>
            <div className="flex max-w-prose flex-col items-start gap-8">
              <Body edit={edit} value={section.text} className={textSizes[section.textSize]} />
              <Buttons edit={edit} items={section.buttons} site={site} />
            </div>
            <div data-at={edit ? "date" : undefined} className="lg:self-start">
              <Facts
                items={[
                  { title: "Date", text: longDate(section.date) || "To be confirmed" },
                  { title: "Place", text: section.place || "To be confirmed" },
                  { title: "Area of focus", text: section.category || "To be confirmed" },
                ]}
              />
            </div>
          </div>
        </>
      );
  }
}

const hideClass: Record<string, string> = { phone: "max-md:hidden", tablet: "md:max-lg:hidden", desktop: "lg:hidden" };
/** These reach the edges of the window by themselves. */
const fullWidth = (section: Section) => ["hero", "slideshow", "leadStory", "leadProject"].includes(section.type);

export function SectionView(props: Props) {
  const { section, edit } = props;
  if (!Object.hasOwn(kinds, section.type)) return null;
  const inside = <Inside {...props} />;
  const tone = kinds[section.type].lightOnly && (isDark(section.tone) || section.tone === "gold") ? "page" : section.tone;
  const background = { page: "", white: "bg-white", stage: "bg-stage", gold: "tone-gold bg-gold", royal: "on-dark tone-dark bg-royal", navy: "on-dark tone-dark bg-navy" }[tone];
  const photo = Boolean(section.photo.src);
  // An opening with a photo fills its own space; everything else gets the chosen space above and below.
  const spaced = !(section.type === "slideshow" || section.type === "leadProject" || (section.type === "hero" && photo));
  const lead = section.type === "leadStory";
  return (
    <section
      id={section.anchor || undefined}
      className={`relative text-ink ${background} ${spaced ? "section-space" : ""} ${edit ? "" : section.hideOn.map((name) => hideClass[name]).join(" ")}`}
      style={{ "--top": lead ? 112 : section.top, "--bottom": lead ? 96 : section.bottom, "--height": section.height } as CSSProperties}
    >
      {fullWidth(section) ? inside : <div className={widths[section.width]}>{inside}</div>}
    </section>
  );
}

/** Which section carries the page's main heading: the first visible one that has a title. */
export const mainSection = (page: Page) => page.sections.find((section) => !section.hidden && section.title && section.type !== "picture");

export function PageView({ page, site, path }: { page: Page; site: Site; path: string }) {
  const visible = page.sections.filter((section) => !section.hidden);
  const main = mainSection(page);
  return (
    <>
      {!main && <h1 className="sr-only">{page.title || site.settings.name}</h1>}
      {visible.map((section) => (
        <SectionView key={section.id} section={section} site={site} path={path} first={section === visible[0]} main={section === main} />
      ))}
    </>
  );
}
