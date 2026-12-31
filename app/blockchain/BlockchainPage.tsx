"use client";

import { ArrowLeft, ArrowRight, Check, ListTree, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SeaHeading } from "../Sea";
import { Ask } from "./demos/review";
import { GrowingChain } from "./figures";
import { parts, type Paper } from "./lessons";
import { Maths } from "./maths";

const lessons = parts.flatMap((part) => part.lessons.map((lesson) => ({ ...lesson, part: part.name })));
const demos = lessons.filter((lesson) => lesson.demo).length;
const STORE = "blockchain-lessons-read";

/** The course: one lesson at a time, each with its own address after the # sign. */
export function BlockchainPage({ papers }: { papers: Paper[] }) {
  const [at, setAt] = useState(0);
  const [read, setRead] = useState<string[]>([]);
  const top = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDetailsElement>(null);
  const lesson = lessons[at];

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(window.localStorage.getItem(STORE) ?? "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the saved list exists only in the browser
      if (Array.isArray(saved)) setRead(saved.filter((id): id is string => typeof id === "string"));
    } catch {
      // Private windows may refuse storage; the course works without it.
    }
    const follow = (first: boolean) => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const place = lessons.findIndex((item) => item.id === id);
      if (place < 0) {
        if (!id) setAt(0);
        return;
      }
      setAt(place);
      if (list.current && window.innerWidth <= 1000) list.current.open = false;
      window.setTimeout(() => {
        top.current?.scrollIntoView({ block: "start", behavior: "instant" });
        if (!first) top.current?.focus({ preventScroll: true });
      }, 0);
    };
    // The list of lessons starts open beside the text, and closed above it on small screens.
    if (list.current && window.innerWidth > 1000) list.current.open = true;
    follow(true);
    const change = () => follow(false);
    window.addEventListener("hashchange", change);
    window.addEventListener("popstate", change);
    return () => {
      window.removeEventListener("hashchange", change);
      window.removeEventListener("popstate", change);
    };
  }, []);

  const mark = () => {
    if (read.includes(lesson.id)) return;
    const next = [...read, lesson.id];
    setRead(next);
    try {
      window.localStorage.setItem(STORE, JSON.stringify(next));
    } catch {
      // See above.
    }
  };
  const before = lessons[at - 1];
  const after = lessons[at + 1];
  const done = lessons.filter((item) => read.includes(item.id)).length;

  return (
    <section className="page-section bc-page">
      <SeaHeading eyebrow="Tutorial and live demos" title="Blockchain">
        Learn how a blockchain works by using one. {lessons.length} lessons, from the first hash to quantum-safe signatures, with the maths and logic behind each and working models that you can use yourself or watch.
      </SeaHeading>
      <GrowingChain />
      <div className="bc-course">
        <details className="bc-list" ref={list}>
          <summary>
            <ListTree size={18} aria-hidden="true" />
            <span>All lessons</span>
            <small>{done} of {lessons.length} read</small>
          </summary>
          <nav aria-label="Blockchain lessons">
            <div className="bc-progress" aria-hidden="true"><i style={{ width: `${(done / lessons.length) * 100}%` }} /></div>
            {parts.map((part) => (
              <div key={part.name}>
                <h2>{part.name}</h2>
                <ol>
                  {part.lessons.map((item) => {
                    const place = lessons.findIndex((other) => other.id === item.id);
                    return (
                      <li key={item.id}>
                        <a href={`#${item.id}`} aria-current={place === at ? "true" : undefined}>
                          <b>{read.includes(item.id) ? <Check size={13} aria-label="Read" /> : place + 1}</b>
                          <span>{item.title}</span>
                          {item.demo && <Play size={12} aria-label="Has a live demo" />}
                        </a>
                      </li>
                    );
                  })}
                </ol>
              </div>
            ))}
          </nav>
        </details>
        <article className="bc-lesson" ref={top} tabIndex={-1} key={lesson.id}>
          <p className="bc-where">Lesson {at + 1} of {lessons.length}, {lesson.part}</p>
          <h2>{lesson.title}</h2>
          <p className="bc-lead">{lesson.lead}</p>
          {lesson.body(papers)}
          <Maths id={lesson.id} />
          {lesson.ask && (
            <section className="bc-demo is-ask" aria-label="Check yourself">
              <h3>Check yourself</h3>
              <Ask question={lesson.ask} />
            </section>
          )}
          <nav className="bc-next" aria-label="Next and previous lesson">
            {before ? <a href={`#${before.id}`}><ArrowLeft size={18} aria-hidden="true" /><span><small>Previous</small>{before.title}</span></a> : <span />}
            {after && <a className="is-next" href={`#${after.id}`} onClick={mark}><span><small>Next</small>{after.title}</span><ArrowRight size={18} aria-hidden="true" /></a>}
          </nav>
          {at === 0 && <p className="bc-note">{demos} lessons have live demos. Press &ldquo;Watch how it works&rdquo; and a demo plays by itself. They run on your device, nothing is sent anywhere, and no real money is involved.</p>}
        </article>
      </div>
    </section>
  );
}
