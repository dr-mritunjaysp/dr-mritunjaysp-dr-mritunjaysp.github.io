import type { CSSProperties, ReactNode } from "react";
import { SeaCanvas } from "./Sea";

/**
 * Graphs of the publication record. They are plain HTML and SVG, so they are
 * readable before any script runs. motion.ts draws them in when they scroll
 * into view and shows the tooltip for every element that has data-tip.
 */
export type Reading = { date: string; citations: number };

export type ChartPaper = {
  title: string;
  authors: string;
  year: number;
  citations: number;
  quartile: number;
};

const SHORT_DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const LONG_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const time = (date: string) => Date.parse(`${date}T00:00:00Z`);

function ChartCard({
  title,
  note,
  source,
  columns,
  rows,
  wide = false,
  children,
}: {
  title: string;
  note: string;
  source: ReactNode;
  columns: string[];
  rows: (string | number)[][];
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <figure className={`chart-card ${wide ? "is-wide" : ""}`}>
      <figcaption>
        <h3>{title}</h3>
        <p>{note}</p>
      </figcaption>
      {children}
      <details className="chart-table">
        <summary>Show the numbers</summary>
        <div>
          <table>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column} scope="col">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index}>
                  {row.map((cell, position) => (
                    <td key={position}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <p className="chart-source">Source: {source}</p>
    </figure>
  );
}

/** Round steps that cover the range, about four of them. */
function ticks(low: number, high: number) {
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find((size) => (high - low) / size <= 4.5) ?? 2000;
  const result: number[] = [];
  for (let value = Math.floor(low / step) * step; value < high + step; value += step) result.push(value);
  return result;
}

export function CitationGrowth({ readings }: { readings: Reading[] }) {
  const first = readings[0];
  const last = readings[readings.length - 1];
  const scale = ticks(first.citations, last.citations);
  const low = scale[0];
  const high = scale[scale.length - 1];
  const x = (date: string) => (100 * (time(date) - time(first.date))) / (time(last.date) - time(first.date));
  const y = (value: number) => 100 - (100 * (value - low)) / (high - low);
  const line = readings.map((reading) => `${x(reading.date).toFixed(2)},${y(reading.citations).toFixed(2)}`).join(" ");
  const months: string[] = [];
  for (let month = new Date(`${first.date.slice(0, 7)}-01T00:00:00Z`); ; ) {
    month.setUTCMonth(month.getUTCMonth() + 1);
    const date = month.toISOString().slice(0, 10);
    if (time(date) > time(last.date)) break;
    months.push(date);
  }

  return (
    <ChartCard
      wide
      title="Citation growth"
      note={`${first.citations} citations on ${LONG_DATE.format(time(first.date))}, ${last.citations} on ${LONG_DATE.format(time(last.date))}. The scale starts at ${low}.`}
      source={`Google Scholar profile, ${readings.length} readings saved by this site.`}
      columns={["Date", "Citations"]}
      rows={readings.map((reading) => [LONG_DATE.format(time(reading.date)), reading.citations])}
    >
      <div className="growth-chart" role="img" aria-label={`Citations rose from ${first.citations} to ${last.citations}`}>
        {scale.map((value) => (
          <span key={value} className="chart-grid" style={{ top: `${y(value)}%` }}>
            <b>{value}</b>
          </span>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" data-draw="" aria-hidden="true">
          <polygon points={`0,100 ${line} 100,100`} />
          <defs>
            <linearGradient id="growth-stroke" x1="0" x2="1">
              <stop offset="0" stopColor="#6d7dff" />
              <stop offset="0.55" stopColor="#4cc3ff" />
              <stop offset="1" stopColor="#7dffe0" />
            </linearGradient>
            <linearGradient id="growth-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#4cc3ff" stopOpacity="0.42" />
              <stop offset="1" stopColor="#6d7dff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polyline points={line} />
        </svg>
        <svg className="growth-light" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={line} />
        </svg>
        {months.map((date) => (
          <span key={date} className="chart-month" style={{ left: `${x(date)}%` }}>
            {SHORT_DATE.format(time(date)).split(" ")[0]}
          </span>
        ))}
        {readings.map((reading, index) => {
          const left = index ? (x(readings[index - 1].date) + x(reading.date)) / 2 : 0;
          const right = index < readings.length - 1 ? (x(reading.date) + x(readings[index + 1].date)) / 2 : 100;
          return (
            <span
              key={reading.date}
              className={`growth-hit ${reading === last ? "is-last" : ""}`}
              style={
                {
                  left: `${left}%`,
                  width: `${right - left}%`,
                  "--at": `${right > left ? (100 * (x(reading.date) - left)) / (right - left) : 0}%`,
                  "--y": `${y(reading.citations)}%`,
                  "--when": `${(x(reading.date) * 0.045).toFixed(2)}s`,
                } as CSSProperties
              }
              data-tip={`${reading.citations} citations|${LONG_DATE.format(time(reading.date))}`}
            />
          );
        })}
        <strong className="growth-now">{last.citations}</strong>
      </div>
    </ChartCard>
  );
}

function Columns({ items, unit }: { items: { label: string; value: number }[]; unit: string }) {
  const most = Math.max(...items.map((item) => item.value));
  return (
    <div className="column-chart">
      {items.map((item, index) => (
        <div key={item.label} style={{ "--when": `${index * 0.35}s` } as CSSProperties} data-tip={`${item.value} ${unit}|${item.label}`} tabIndex={0}>
          <span className="column-space">
            <strong>{item.value}</strong>
            <span className="column" data-rise="" style={{ height: `${(82 * item.value) / most}%` }} />
          </span>
          <span className="column-label">{item.label}</span>
        </div>
      ))}
    </div>
  );
}

function byYear(papers: ChartPaper[], value: (paper: ChartPaper) => number) {
  const years = papers.map((paper) => paper.year);
  const items: { label: string; value: number }[] = [];
  for (let year = Math.min(...years); year <= Math.max(...years); year++) {
    items.push({
      label: String(year),
      value: papers.filter((paper) => paper.year === year).reduce((sum, paper) => sum + value(paper), 0),
    });
  }
  return items;
}

export function PapersPerYear({ papers }: { papers: ChartPaper[] }) {
  const items = byYear(papers, () => 1);
  return (
    <ChartCard
      title="Papers per year"
      note={`${papers.length} papers, by publication year.`}
      source="the publication list on this site."
      columns={["Year", "Papers"]}
      rows={items.map((item) => [item.label, item.value])}
    >
      <Columns items={items} unit="papers" />
    </ChartCard>
  );
}

/** The same years, bars and right-hand scale as the "Cited by" graph on Google Scholar. */
export function CitationsPerYear({ years, total }: { years: { year: number; citations: number }[]; total: number }) {
  const most = Math.max(...years.map((item) => item.citations));
  const scale = ticks(0, most).filter((value, index, all) => !index || all[index - 1] < most);
  const high = scale[scale.length - 1];
  const sum = years.reduce((before, item) => before + item.citations, 0);
  return (
    <ChartCard
      title="Citations per year"
      note={`Citations received in each year, as on Google Scholar. These years add up to ${sum}, and the profile total is ${total}.`}
      source="the Cited by graph on the Google Scholar profile."
      columns={["Year", "Citations received"]}
      rows={years.map((item) => [item.year, item.citations])}
    >
      <div className="scholar-chart">
        {scale.map((value) => (
          <span key={value} className="chart-grid" style={{ bottom: `${(100 * value) / high}%` }}>
            <b>{value}</b>
          </span>
        ))}
        {years.map((item, index) => (
          <div
            key={item.year}
            style={{ "--when": `${index * 0.35}s` } as CSSProperties}
            data-tip={`${item.citations} citations|received in ${item.year}`}
            tabIndex={0}
          >
            <strong>{item.citations}</strong>
            <span className="column" data-rise="" style={{ height: `${(100 * item.citations) / high}%` }} />
            <span className="column-label">{item.year}</span>
          </div>
        ))}
      </div>
    </ChartCard>
  );
}

const byCitations = (papers: ChartPaper[]) => [...papers].sort((a, b) => b.citations - a.citations);

export function MostCitedChart({ papers, linkFor }: { papers: ChartPaper[]; linkFor: (title: string) => string }) {
  const top = byCitations(papers).slice(0, 10);
  return (
    <ChartCard
      wide
      title="Top 10 papers"
      note="Ranked by citations. Each title opens the paper on Google Scholar."
      source="Google Scholar counts for the papers on this site."
      columns={["Paper", "Year", "Citations"]}
      rows={top.map((paper) => [paper.title, paper.year, paper.citations])}
    >
      <ol className="race-chart">
        {top.map((paper, index) => (
          <li key={paper.title} style={{ "--when": `${index * 0.18}s` } as CSSProperties}>
            <b>{index + 1}</b>
            <a href={linkFor(paper.title)} target="_blank" rel="noreferrer">
              {paper.title}
            </a>
            <strong data-count={paper.citations}>{paper.citations}</strong>
            <span className="race-track">
              <span data-bar="" style={{ width: `${(100 * paper.citations) / top[0].citations}%` }} />
            </span>
          </li>
        ))}
      </ol>
    </ChartCard>
  );
}

export function CitationShare({ papers, total }: { papers: ChartPaper[]; total: number }) {
  const top = byCitations(papers).slice(0, 5);
  const sum = top.reduce((before, paper) => before + paper.citations, 0);
  const share = Math.round((100 * sum) / total);
  const around = 2 * Math.PI * 42;
  return (
    <ChartCard
      title="Weight of the top five"
      note={`The five most cited papers hold ${sum} of the ${total} citations.`}
      source="Google Scholar profile."
      columns={["Paper", "Citations"]}
      rows={top.map((paper) => [paper.title, paper.citations])}
    >
      <div className="ring-chart" tabIndex={0} data-tip={`${share}%|${sum} of ${total} citations`}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <linearGradient id="ring-stroke" x1="0" x2="1" y1="1" y2="0">
              <stop offset="0" stopColor="#6d7dff" />
              <stop offset="1" stopColor="#7dffe0" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="42" />
          <circle className="ring-value" cx="50" cy="50" r="42" strokeDasharray={`${(around * share) / 100} ${around}`} />
        </svg>
        <span className="ring-light" aria-hidden="true" />
        <p>
          <strong>
            <span data-count={share}>{share}</span>%
          </strong>
          of all citations
        </p>
      </div>
    </ChartCard>
  );
}

export function CitationRate({ papers }: { papers: ChartPaper[] }) {
  // Counts the publication year itself, so a paper from this year has one year.
  const now = 2026;
  const items = papers
    .filter((paper) => paper.year <= now)
    .map((paper) => ({ ...paper, rate: paper.citations / (now - paper.year + 1) }))
    .sort((a, b) => b.rate - a.rate)
    .slice(0, 6);
  return (
    <ChartCard
      title="Fastest growing"
      note="Citations divided by years since publication, counted to 2026."
      source="worked out from Google Scholar counts."
      columns={["Paper", "Citations a year"]}
      rows={items.map((item) => [item.title, item.rate.toFixed(1)])}
    >
      <ol className="rate-chart">
        {items.map((item, index) => (
          <li
            key={item.title}
            tabIndex={0}
            style={{ "--when": `${index * 0.2}s` } as CSSProperties}
            data-tip={`${item.rate.toFixed(1)} a year|${item.title}`}
          >
            <span>{item.title.split(/[:(]/)[0]}</span>
            <strong>{Math.round(item.rate)}</strong>
            <i>
              <i data-bar="" style={{ width: `${(100 * item.rate) / items[0].rate}%` }} />
            </i>
          </li>
        ))}
      </ol>
    </ChartCard>
  );
}

export function PaperTimeline({ papers }: { papers: ChartPaper[] }) {
  const years = papers.map((paper) => paper.year);
  const first = Math.min(...years);
  const last = Math.max(...years);
  const scale = ticks(0, Math.max(...papers.map((paper) => paper.citations)));
  const high = scale[scale.length - 1];
  return (
    <ChartCard
      wide
      title="Every paper by year and citations"
      note={`Each light is one paper. Higher means more citations. ${papers.length} papers, ${first} to ${last}.`}
      source="Google Scholar counts for the papers on this site."
      columns={["Paper", "Year", "Citations"]}
      rows={byCitations(papers).map((paper) => [paper.title, paper.year, paper.citations])}
    >
      <div className="star-chart">
        {scale.map((value) => (
          <span key={value} className="chart-grid" style={{ bottom: `${(100 * value) / high}%` }}>
            <b>{value}</b>
          </span>
        ))}
        {Array.from({ length: last - first + 1 }, (_, index) => {
          const list = byCitations(papers.filter((paper) => paper.year === first + index));
          return (
            <div key={index}>
              {list.map((paper, place) => (
                <span
                  key={paper.title}
                  className="star"
                  data-pop=""
                  tabIndex={0}
                  data-tip={`${paper.citations} citations|${paper.title}`}
                  style={
                    {
                      // Side by side in rank order, so that equal counts do not cover each other.
                      left: `${(100 * (place + 1)) / (list.length + 1)}%`,
                      bottom: `${(100 * paper.citations) / high}%`,
                      "--when": `${(index * 0.5 + place * 0.13).toFixed(2)}s`,
                    } as CSSProperties
                  }
                />
              ))}
              <span className="column-label">{first + index}</span>
            </div>
          );
        })}
      </div>
    </ChartCard>
  );
}

export function HIndexChart({ papers, hIndex }: { papers: { title: string; citations: number }[]; hIndex: number }) {
  const ranked = [...papers].sort((a, b) => b.citations - a.citations);
  const most = ranked[0].citations;
  return (
    <ChartCard
      wide
      title={`Why the h-index is ${hIndex}`}
      note={`${hIndex} papers have at least ${hIndex} citations each. They are the bright columns that reach the dashed line.`}
      source="Google Scholar profile, papers ranked by citations."
      columns={["Rank", "Paper", "Citations"]}
      rows={ranked.map((paper, index) => [index + 1, paper.title, paper.citations])}
    >
      <div className="rank-chart">
        <span className="rank-line" style={{ bottom: `${(100 * hIndex) / most}%` }}>
          <b>{hIndex} citations</b>
        </span>
        {ranked.map((paper, index) => (
          <span
            key={paper.title}
            className="rank-slot"
            tabIndex={0}
            data-tip={`${paper.citations} citations|${index + 1}. ${paper.title}`}
          >
            <span
              className={`column ${index < hIndex ? "" : "is-light"}`}
              data-rise=""
              style={{ height: `${(100 * paper.citations) / most}%` }}
            />
          </span>
        ))}
      </div>
      <div className="rank-axis" aria-hidden="true">
        <span>Most cited</span>
        <span>Least cited</span>
      </div>
    </ChartCard>
  );
}

export function QuartileChart({ papers }: { papers: ChartPaper[] }) {
  const parts = [
    { label: "Q1 journals", quartile: 1 },
    { label: "Q2 journals", quartile: 2 },
    { label: "Other", quartile: 0 },
  ].map((part) => ({
    ...part,
    value: papers.filter((paper) => (part.quartile ? paper.quartile === part.quartile : ![1, 2].includes(paper.quartile))).length,
  }));
  return (
    <ChartCard
      wide
      title="Where the papers appeared"
      note="By journal quartile. Other means two conference papers and one preprint."
      source="the labels in the publication list on this site."
      columns={["Group", "Papers"]}
      rows={parts.map((part) => [part.label, part.value])}
    >
      <div className="share-bar" data-draw="">
        {parts.map((part, index) => (
          <span
            key={part.label}
            className={`share-${index}`}
            style={{ flexGrow: part.value }}
            tabIndex={0}
            data-tip={`${part.value} papers|${part.label}, ${Math.round((100 * part.value) / papers.length)}%`}
          >
            {part.value}
          </span>
        ))}
      </div>
      <ul className="share-legend">
        {parts.map((part, index) => (
          <li key={part.label}>
            <i className={`share-${index}`} />
            {part.label}
          </li>
        ))}
      </ul>
    </ChartCard>
  );
}

const SELF = "Mritunjay Shall Peelam";

function coauthorGraph(papers: ChartPaper[]) {
  const counts = new Map<string, number>();
  const links = new Map<string, number>();
  for (const paper of papers) {
    const names = [
      ...new Set(
        paper.authors
          .split(/,\s*and\s+|,\s*|\s+and\s+/)
          .filter((name) => name && name !== "collaborators")
          .map((name) => (name === "Shall Mritunjay Peelam" ? SELF : name)),
      ),
    ].sort();
    names.forEach((name, index) => {
      counts.set(name, (counts.get(name) ?? 0) + 1);
      for (const other of names.slice(index + 1)) {
        const key = `${name}|${other}`;
        links.set(key, (links.get(key) ?? 0) + 1);
      }
    });
  }
  const people = [...counts]
    .filter(([name]) => name !== SELF)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  const nodes = [
    { name: SELF, papers: counts.get(SELF) ?? 0 },
    ...people.map(([name, papers]) => ({ name, papers })),
  ];
  const at = new Map(nodes.map((node, index) => [node.name, index]));
  const edges = [...links].map(([key, papers]) => {
    const [a, b] = key.split("|");
    return { a: at.get(a)!, b: at.get(b)!, papers };
  });
  return { nodes, edges };
}

export function CoauthorNetwork({ papers }: { papers: ChartPaper[] }) {
  const { nodes, edges } = coauthorGraph(papers);
  return (
    <ChartCard
      wide
      title="Research network"
      note={`${nodes.length - 1} named co-authors. Bigger and closer means more papers together. Drag to turn it, or point at a name to see its links.`}
      source="author names in the publication list on this site."
      columns={["Co-author", "Papers together"]}
      rows={nodes.slice(1).map((node) => [node.name, node.papers])}
    >
      <div className="network-chart">
        <SeaCanvas
          kind="network"
          graph={JSON.stringify({ nodes, edges })}
          label={`Network of ${SELF} and ${nodes.length - 1} co-authors`}
        />
      </div>
    </ChartCard>
  );
}
