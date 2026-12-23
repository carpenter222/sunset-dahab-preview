import { startSeaScene, type SceneView } from "./sea-scene-gl"

/** The first message brings the canvas; later ones bring only what changed. */
export type SceneMessage = Partial<SceneView> & { canvas?: OffscreenCanvas }

const view: SceneView = { width: 0, height: 0, ratio: 1, phone: false, x: 0, y: 0, scroll: 0, visible: false, paused: false }
let refresh: (() => void) | undefined

onmessage = async ({ data: { canvas, ...change } }: MessageEvent<SceneMessage>) => {
  Object.assign(view, change)
  if (canvas) refresh = await startSeaScene(canvas, view, (state) => postMessage(state))
  else refresh?.()
}
