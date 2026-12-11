"use client";

import Image from "next/image";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

const features = {
  today: {
    label: "Today",
    title: "Know who’s waiting.",
    body: "See overdue replies, upcoming commitments and open deal value together. Start with the people who need you today.",
    image: "today",
    width: 1000,
    height: 645,
    alt: "Today showing a sample daily briefing and priority follow-ups",
  },
  focus: {
    label: "Focus Mode",
    title: "One conversation at a time.",
    body: "Read the latest note beside an editable draft. Open it in your email app, finish the follow-up, or set it aside for another day.",
    image: "focus",
    width: 1000,
    height: 575,
    alt: "Focus Mode with a client’s context beside an editable email",
  },
  capture: {
    label: "Lead capture",
    title: "Start with the conversation.",
    body: "Paste an email and review the contact, opportunity and next step together. Save just the details you want to keep.",
    image: "capture",
    width: 1000,
    height: 524,
    alt: "Editable extracted details and the original sample email",
  },
  brief: {
    label: "Brief Me",
    title: "Pick up where you left off.",
    body: "Read a briefing drawn from the client’s notes, deals and follow-ups. Review the next step and schedule it on their record.",
    image: "brief",
    width: 1000,
    height: 554,
    alt: "A sample contact’s notes, deals and Brief Me panel",
  },
  ask: {
    label: "Ask Leadline",
    title: "Ask your own records.",
    body: "Find the quiet opportunities, the overdue replies and the context behind them. Ask a follow-up question without leaving your workspace.",
    image: "ask",
    width: 500,
    height: 445,
    alt: "Ask Leadline displaying questions about the sample workspace",
  },
};

export function FeaturePreview({ group }: { group: "work" | "intelligence" }) {
  const keys = group === "work" ? (["today", "focus"] as const) : (["capture", "brief", "ask"] as const);
  return (
    <Tabs defaultValue={keys[0]} className="feature-preview">
      <TabsList aria-label={group === "work" ? "Daily workflows" : "AI workflows"}>
        {keys.map((k) => (
          <TabsTrigger key={k} value={k}>
            {features[k].label}
          </TabsTrigger>
        ))}
      </TabsList>
      {keys.map((k) => (
        <TabsContent value={k} key={k} className={`feature-layout ${group === "intelligence" ? "reverse" : ""}`}>
          <div>
            <h3 className="editorial text-3xl">{features[k].title}</h3>
            <p className="mt-4 max-w-md leading-relaxed text-muted-foreground">{features[k].body}</p>
          </div>
          <div className="feature-shot">
            <Image
              src={`/previews/${features[k].image}.webp`}
              alt={features[k].alt}
              width={features[k].width}
              height={features[k].height}
              sizes="(max-width: 760px) 90vw, 55vw"
            />
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}
