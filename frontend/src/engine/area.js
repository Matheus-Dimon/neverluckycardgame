/*
 * The room the board leaves to the field: the canvas goes from edge to edge of the stone frame of the
 * table, behind the panels, and the part of it that no panel covers is where everybody has to be seen.
 */
const box = (el) => el?.getBoundingClientRect()
const around = (list) => {
  const boxes = list.map(box).filter(b => b?.width)
  const x = Math.min(...boxes.map(b => b.left)), y = Math.min(...boxes.map(b => b.top))
  return { x, y, width: Math.max(...boxes.map(b => b.right)) - x, height: Math.max(...boxes.map(b => b.bottom)) - y }
}

/**
 * { width, height, area } for the engine, in CSS px from the corner of the table; null while there is no
 * table to measure. page: where that corner is on the page, { left, top }. tight: the tab of the next draws
 * finds no room beside the rows (engine.css sends it up to the wall, where nobody stands); top: where that
 * is on the page.
 */
export function measure(root) {
  const rows = [...root.querySelectorAll('.board-section')], lanes = [...root.querySelectorAll('.field-row')]
  if (!rows.length || !lanes.length) return null
  // The hall reaches the stone frame of the table; the hand keeps its own place under it
  const frame = box(root), sections = around(rows), free = around(lanes)
  const all = { x: frame.left + root.clientLeft, y: frame.top + root.clientTop, width: root.clientWidth }
  all.height = sections.y + sections.height + 4 - all.y
  // The panel of the next draws lies over the right end of the field on some screens: where there is room to spare, the rows stay clear of it
  const draws = box(document.querySelector('.next-draws'))
  const clear = draws?.width ? draws.left - 6 - free.x : Infinity
  const over = clear < free.width, spare = clear > free.height * 1.2
  if (over && spare) free.width = clear
  if (!(all.width > 0 && all.height > 0 && free.width > 0 && free.height > 0)) return null
  return {
    width: Math.round(all.width), height: Math.round(all.height), area: { x: free.x - all.x, y: free.y - all.y, width: free.width, height: free.height },
    page: { left: all.x, top: all.y }, tight: over && !spare, top: Math.round(free.y),
  }
}

/** The panels slide into place when the match opens: resolves when the room they leave has stopped changing. */
export async function settled(root, gone = () => false) {
  let last = '', same = 0
  for (let i = 0; i < 60 && same < 4 && !gone(); i++) {
    await new Promise(done => requestAnimationFrame(() => setTimeout(done, 120)))
    const now = JSON.stringify(measure(root))
    same = now === last && now !== 'null' ? same + 1 : 0
    last = now
  }
}
