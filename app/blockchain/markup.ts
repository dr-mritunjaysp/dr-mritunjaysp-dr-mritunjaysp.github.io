/**
 * The small markup of the maths texts:
 *   ## heading          $inline formula$        $$ formula on its own line $$        **bold**
 *   | table | row |     - or 1. list            @name puts a demo or figure there
 *   [proof Title] ... [/]    also [logic ...] and [example ...]: a marked box
 *   [try Question] ... [/]   a question with a solution that opens on a press
 */
export type Piece = { kind: "text" | "bold" | "math"; text: string };
export type Block =
  | { kind: "heading"; text: string }
  | { kind: "math"; text: string }
  | { kind: "slot"; text: string }
  | { kind: "text"; pieces: Piece[] }
  | { kind: "list"; ordered: boolean; items: Piece[][] }
  | { kind: "table"; rows: Piece[][][] }
  | { kind: "box"; type: string; title: Piece[]; blocks: Block[] };

/** Straight quotes become typographic ones. */
const quotes = (text: string) => text.replace(/(^|[\s(])"/g, "$1\u201c").replace(/"/g, "\u201d").replace(/'/g, "\u2019");

export function inline(text: string): Piece[] {
  return text
    .split(/(\$[^$]+\$|\*\*[^*]+\*\*)/)
    .filter(Boolean)
    .map((part) => (part.startsWith("$") ? { kind: "math", text: part.slice(1, -1).trim() } : part.startsWith("**") ? { kind: "bold", text: quotes(part.slice(2, -2)) } : { kind: "text", text: quotes(part) }));
}

/** Cuts a table row at the bars that are not part of a formula. */
const cells = (row: string) => row.trim().slice(1, -1).split(/\|(?=(?:[^$]*\$[^$]*\$)*[^$]*$)/).map((cell) => inline(cell.trim()));

export function parse(text: string): Block[] {
  const root: Block[] = [];
  let into = root;
  const lines = text.split("\n");
  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at].trim();
    const open = line.match(/^\[(proof|logic|example|try) (.+)\]$/);
    const item = /^(- |\d+\. )/;
    if (!line) continue;
    if (open) {
      const blocks: Block[] = [];
      root.push({ kind: "box", type: open[1], title: inline(open[2]), blocks });
      into = blocks;
    } else if (line === "[/]") into = root;
    else if (line.startsWith("## ")) into.push({ kind: "heading", text: line.slice(3) });
    else if (line.startsWith("@")) into.push({ kind: "slot", text: line.slice(1) });
    else if (line.startsWith("$$")) into.push({ kind: "math", text: line.slice(2, -2).trim() });
    else if (line.startsWith("| ")) {
      const rows = [cells(line)];
      while (lines[at + 1]?.trim().startsWith("| ")) rows.push(cells(lines[(at += 1)]));
      into.push({ kind: "table", rows });
    } else if (item.test(line)) {
      const items = [inline(line.replace(item, ""))];
      while (item.test(lines[at + 1] ?? "")) items.push(inline(lines[(at += 1)].replace(item, "")));
      into.push({ kind: "list", ordered: /^\d/.test(line), items });
    } else into.push({ kind: "text", pieces: inline(line) });
  }
  return root;
}

export const keyOf = (tex: string, display: boolean) => `${display ? "D" : "I"} ${tex}`;

export function formulasIn(text: string): { key: string; tex: string; display: boolean }[] {
  const found: { key: string; tex: string; display: boolean }[] = [];
  const add = (tex: string, display: boolean) => found.push({ key: keyOf(tex, display), tex, display });
  const pieces = (list: Piece[]) => list.forEach((piece) => piece.kind === "math" && add(piece.text, false));
  const walk = (blocks: Block[]) =>
    blocks.forEach((block) => {
      if (block.kind === "math") add(block.text, true);
      if (block.kind === "text") pieces(block.pieces);
      if (block.kind === "list") block.items.forEach(pieces);
      if (block.kind === "table") block.rows.flat().forEach(pieces);
      if (block.kind === "box") {
        pieces(block.title);
        walk(block.blocks);
      }
    });
  walk(parse(text));
  return found;
}
