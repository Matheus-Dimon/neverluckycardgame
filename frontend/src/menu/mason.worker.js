/* Paints a wall of the menu (stonework.js) away from the page, which goes on answering meanwhile (Masonry.jsx). */
import { painting } from './stonework.js'

self.onmessage = ({ data: { id, scene } }) => {
  const pixels = new Uint8ClampedArray(scene.width * scene.height * 4), rows = painting(scene, pixels)
  while (!rows.next().done);
  self.postMessage({ id, pixels }, [pixels.buffer])
}
