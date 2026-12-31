"use client";

import { Fragment, type ReactNode } from "react";
import { BirthdayDemo, CurveDemo, ErasureDemo, LossDemo, ShaDemo, SmallSignDemo, StackDemo, WaitingDemo } from "./demos/maths";
import { CurveFigure } from "./figures";
import formulas from "./formulas.json";
import { keyOf, parse, type Block, type Piece } from "./markup";
import { agreement } from "./maths/agreement";
import { building } from "./maths/building";
import { foundations } from "./maths/foundations";
import { programs } from "./maths/programs";
import { use } from "./maths/use";

const texts: Record<string, string> = { ...foundations, ...building, ...agreement, ...programs, ...use };
const ready = formulas as Record<string, string>;
const slots: Record<string, () => ReactNode> = {
  sha: ShaDemo, birthday: BirthdayDemo, curve: CurveDemo, ecdsa: SmallSignDemo, waiting: WaitingDemo, stack: StackDemo, loss: LossDemo, erasure: ErasureDemo, curvefigure: CurveFigure,
};
const names: Record<string, string> = { proof: "Proof", logic: "The logic", example: "Worked example" };

/** The formulas were turned into MathML beforehand, from texts in this folder only. */
const Formula = ({ tex, display }: { tex: string; display?: boolean }) => <span dangerouslySetInnerHTML={{ __html: ready[keyOf(tex, Boolean(display))] ?? tex }} />;

function Pieces({ list }: { list: Piece[] }) {
  return list.map((piece, index) =>
    piece.kind === "math" ? <Formula key={index} tex={piece.text} /> : piece.kind === "bold" ? <strong key={index}>{piece.text}</strong> : <Fragment key={index}>{piece.text}</Fragment>,
  );
}

function Blocks({ list }: { list: Block[] }) {
  return list.map((block, index) => {
    if (block.kind === "heading") return <h4 key={index}>{block.text}</h4>;
    if (block.kind === "text") return <p key={index}><Pieces list={block.pieces} /></p>;
    if (block.kind === "math") return <div key={index} className="bc-formula" tabIndex={0} role="group" aria-label="Formula"><Formula tex={block.text} display /></div>;
    if (block.kind === "list") {
      const List = block.ordered ? "ol" : "ul";
      return <List key={index}>{block.items.map((item, place) => <li key={place}><Pieces list={item} /></li>)}</List>;
    }
    if (block.kind === "table") {
      const [head, ...rows] = block.rows;
      return (
        <div key={index} className="bc-table" tabIndex={0} role="region" aria-label="Table">
          <table>
            <thead><tr>{head.map((cell, place) => <th key={place} scope="col"><Pieces list={cell} /></th>)}</tr></thead>
            <tbody>{rows.map((row, line) => <tr key={line}>{row.map((cell, place) => (place ? <td key={place}><Pieces list={cell} /></td> : <th key={place} scope="row"><Pieces list={cell} /></th>))}</tr>)}</tbody>
          </table>
        </div>
      );
    }
    if (block.kind === "slot") {
      const Slot = slots[block.text];
      return <Slot key={index} />;
    }
    if (block.type === "try") {
      return (
        <details key={index} className="bc-try">
          <summary><b>Work it out</b><span><Pieces list={block.title} /></span><i>Show the solution</i></summary>
          <div><Blocks list={block.blocks} /></div>
        </details>
      );
    }
    return (
      <section key={index} className={`bc-box-text is-${block.type}`}>
        <h5><span>{names[block.type]}</span><Pieces list={block.title} /></h5>
        <Blocks list={block.blocks} />
      </section>
    );
  });
}

/** The maths and logic behind a lesson. */
export function Maths({ id }: { id: string }) {
  if (!texts[id]) return null;
  return (
    <section className="bc-maths" aria-label="The maths and logic">
      <h3>{id === "glossary" ? "Formulas and signs" : "The maths and logic behind it"}</h3>
      <Blocks list={parse(texts[id])} />
    </section>
  );
}
