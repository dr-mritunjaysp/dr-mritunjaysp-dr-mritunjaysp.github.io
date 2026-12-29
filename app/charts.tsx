import type { CSSProperties, ReactNode } from "react";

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
                } as CSSProperties
              }
              data-tip={`${reading.citations} citations|${LONG_DATE.format(time(reading.date))}`}
            />
          );
        })}
      </div>
    </ChartCard>
  );
}

function Columns({ items, unit }: { items: { label: string; value: number }[]; unit: string }) {
  const most = Math.max(...items.map((item) => item.value));
  return (
    <div className="column-chart">
      {items.map((item) => (
        <div key={item.label} data-tip={`${item.value} ${unit}|${item.label}`} tabIndex={0}>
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

export function CitationsByYear({ papers }: { papers: ChartPaper[] }) {
  const items = byYear(papers, (paper) => paper.citations);
  return (
    <ChartCard
      title="Citations by publication year"
      note="All citations so far, grouped by the year each paper came out."
      source="Google Scholar counts for the papers on this site."
      columns={["Publication year", "Citations"]}
      rows={items.map((item) => [item.label, item.value])}
    >
      <Columns items={items} unit="citations" />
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
      note={`${hIndex} papers have at least ${hIndex} citations each. They are the darker columns, above the dashed line.`}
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
      note="By journal quartile. Other means conference papers and journals listed here without a quartile."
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

  // Fixed places: the two most frequent authors in the middle, people with
  // several shared papers around them, and everyone else on the outside.
  const [closest, ...others] = people;
  const inner = others.filter(([, papers]) => papers > 1);
  const outer = others.filter(([, papers]) => papers === 1);
  const left = Math.ceil(inner.length / 2);
  const round = (value: number) => Math.round(value * 10) / 10;
  const nodes = [
    { name: SELF, papers: counts.get(SELF) ?? 0, x: 50, y: 37 },
    { name: closest[0], papers: closest[1], x: 50, y: 62 },
    ...inner.map(([name, papers], index) => {
      const onLeft = index % 2 === 0;
      const size = onLeft ? left : inner.length - left;
      const y = (100 * (Math.floor(index / 2) + 0.5)) / size;
      const bend = Math.abs(y - 50) / 50;
      return { name, papers, x: round(onLeft ? 21 + 11 * bend : 79 - 11 * bend), y: round(14 + 0.7 * y) };
    }),
    ...outer.map(([name, papers], index) => {
      const angle = (2 * Math.PI * (index + 0.5)) / outer.length - Math.PI / 2;
      return { name, papers, x: round(50 + 47 * Math.cos(angle)), y: round(48 + 45 * Math.sin(angle)) };
    }),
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
      note={`${nodes.length - 1} named co-authors. A bigger circle means more papers together, and a line joins people who share a paper.`}
      source="author names in the publication list on this site."
      columns={["Co-author", "Papers together"]}
      rows={nodes.slice(1).map((node) => [node.name, node.papers])}
    >
      <div className="network-chart">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {edges.map(({ a, b, papers: shared }) => (
            <line
              key={`${a}-${b}`}
              x1={nodes[a].x}
              y1={nodes[a].y}
              x2={nodes[b].x}
              y2={nodes[b].y}
              style={{ strokeWidth: Math.min(5, 0.8 + shared * 0.3) }}
              data-a={a}
              data-b={b}
              className={a && b ? "" : "is-own"}
            />
          ))}
        </svg>
        {nodes.map((node, index) => {
          const size = index ? 14 + Math.sqrt(node.papers) * 9 : 74;
          return (
            <span
              key={node.name}
              className={`network-node ${index ? "" : "is-self"} ${node.papers < 2 ? "is-small" : ""}`}
              data-node={index}
              data-pop=""
              tabIndex={0}
              data-tip={index ? `${node.papers} ${node.papers === 1 ? "paper" : "papers"} together|${node.name}` : `${papers.length} papers|${node.name}`}
              style={{ left: `${node.x}%`, top: `${node.y}%`, "--size": `${size}px`, "--beat": `${5 + (index % 5)}s` } as CSSProperties}
            >
              <i />
              <b>{node.name}</b>
            </span>
          );
        })}
      </div>
    </ChartCard>
  );
}
