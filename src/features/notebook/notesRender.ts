/**
 * notesRender — markdown-lite parser THUẦN (Phase D, LOG #057).
 * §6.3: heading, bold/italic, danh sách, checklist, liên kết — KHÔNG phải
 * trình soạn thảo Word; parser tối giản, an toàn (không HTML injection —
 * UI render qua React element, không dangerouslySetInnerHTML).
 *
 * Cú pháp hỗ trợ:
 *   # H1 … ###### H6
 *   - [ ] checklist chưa xong / - [x] xong (x/X)
 *   - danh sách gạch (cả * đầu dòng)
 *   **bold**  *italic*  `code`  [text](https://…)
 * Dòng trống phân đoạn. Mỗi block/item giữ `line` (index dòng trong body)
 * để preview click checklist sửa lại đúng dòng source.
 */

export type MdInline =
  | { t: 'text'; v: string }
  | { t: 'bold'; v: string }
  | { t: 'italic'; v: string }
  | { t: 'code'; v: string }
  | { t: 'link'; v: string; href: string };

export type MdBlock =
  | { kind: 'heading'; level: number; runs: MdInline[]; line: number }
  | { kind: 'paragraph'; runs: MdInline[]; line: number }
  | { kind: 'list'; items: Array<{ runs: MdInline[]; line: number }> }
  | { kind: 'checklist'; items: Array<{ done: boolean; runs: MdInline[]; line: number }> };

const SAFE_HREF = /^(https?:\/\/|mailto:)/i;

/** Bóc cú pháp inline 1 lượt: bold → italic → code → link. Lồng nhau đơn giản. */
export function parseInline(line: string): MdInline[] {
  const runs: MdInline[] = [];
  const re =
    /\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line)) !== null) {
    if (m.index > last) runs.push({ t: 'text', v: line.slice(last, m.index) });
    if (m[1] !== undefined) runs.push({ t: 'bold', v: m[1] });
    else if (m[2] !== undefined) runs.push({ t: 'italic', v: m[2] });
    else if (m[3] !== undefined) runs.push({ t: 'code', v: m[3] });
    else if (m[4] !== undefined && m[5] !== undefined) {
      const href = m[5];
      if (SAFE_HREF.test(href)) runs.push({ t: 'link', v: m[4], href });
      else runs.push({ t: 'text', v: m[4] });
    }
    last = m.index + m[0].length;
  }
  if (last < line.length) runs.push({ t: 'text', v: line.slice(last) });
  return runs;
}

export function parseNoteBlocks(body: string): MdBlock[] {
  const blocks: MdBlock[] = [];
  const lines = body.split('\n');
  let para: Array<{ text: string; line: number }> = [];

  const flushPara = (): void => {
    if (para.length === 0) return;
    blocks.push({ kind: 'paragraph', runs: parseInline(para.map((p) => p.text).join(' ')), line: para[0].line });
    para = [];
  };

  lines.forEach((raw, idx) => {
    const line = raw.trimEnd();
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      flushPara();
      blocks.push({ kind: 'heading', level: heading[1].length, runs: parseInline(heading[2].trim()), line: idx });
      return;
    }
    const check = /^[-*]\s+\[([ xX])\]\s+(.*)$/.exec(line);
    if (check) {
      flushPara();
      const prev = blocks[blocks.length - 1];
      const item = { done: check[1].toLowerCase() === 'x', runs: parseInline(check[2]), line: idx };
      if (prev && prev.kind === 'checklist') prev.items.push(item);
      else blocks.push({ kind: 'checklist', items: [item] });
      return;
    }
    const bullet = /^[-*]\s+(.*)$/.exec(line);
    if (bullet) {
      flushPara();
      const prev = blocks[blocks.length - 1];
      const item = { runs: parseInline(bullet[1]), line: idx };
      if (prev && prev.kind === 'list') prev.items.push(item);
      else blocks.push({ kind: 'list', items: [item] });
      return;
    }
    if (line.trim() === '') {
      flushPara();
      return;
    }
    para.push({ text: line.trim(), line: idx });
  });
  flushPara();
  return blocks;
}

/**
 * Bật/tắt checklist item trong body TEXT (preview click ☑ sửa lại source).
 * @param lineIndex index dòng trong body chứa "- [ ]/- [x]" (0-based)
 * @returns body mới; dòng không phải checklist → body nguyên bản.
 */
export function toggleChecklist(body: string, lineIndex: number): string {
  const lines = body.split('\n');
  if (lineIndex < 0 || lineIndex >= lines.length) return body;
  const check = /^([-*]\s+\[)([ xX])(\]\s+.*)$/.exec(lines[lineIndex]);
  if (!check) return body;
  lines[lineIndex] = `${check[1]}${check[2].toLowerCase() === 'x' ? ' ' : 'x'}${check[3]}`;
  return lines.join('\n');
}
