import { phi } from './math.mjs'

export function activationSlope(act, z) {
  if (act === 'linear') return 1
  if (act === 'relu') return z > 0 ? 1 : 0
  const value = phi[act](z)
  return act === 'tanh' ? 1 - value * value : value * (1 - value)
}

export function neuron({ x1, x2, w1, w2, b, act }) {
  const terms = [x1 * w1, x2 * w2, b]
  const sum = terms.reduce((a, v) => a + v, 0)
  const z = Math.abs(sum) < 1e-12 ? 0 : sum
  return { terms, z, output: phi[act](z), slope: activationSlope(act, z) }
}

export function gradient(w, act, eta, x = 2, target = 1) {
  const z = x * w
  const prediction = phi[act](z)
  const residual = prediction - target
  const slope = activationSlope(act, z)
  const grad = residual * slope * x
  const next = w - eta * grad
  const loss = residual ** 2 / 2
  const nextLoss = (phi[act](next * x) - target) ** 2 / 2
  return { z, prediction, residual, slope, grad, next, loss, nextLoss }
}

export function batch({ a, b, limit, dynamic }) {
  const length = dynamic ? Math.min(limit, Math.max(a, b)) : limit
  const rows = [a,b].map(original => {
    const kept = Math.min(original, length)
    const pad = length - kept
    const cut = original - kept
    const mask = Array.from({ length }, (_, i) => Number(i < kept))
    return { original, kept, pad, cut, mask, unmaskedMean: 2 * kept / length }
  })
  return { length, rows, totalPad: rows[0].pad + rows[1].pad }
}

export const image = [
  [1, 1, 2, 7, 8],
  [0, 2, 3, 8, 9],
  [1, 3, 4, 9, 8],
  [0, 1, 3, 8, 7],
  [1, 0, 2, 7, 6]
]
export const filters = {
  edge: [-1, 0, 1, -1, 0, 1, -1, 0, 1],
  blur: Array(9).fill(1 / 9),
  sharp: [0, -1, 0, -1, 5, -1, 0, -1, 0]
}

export function spatial({ mode, kernel, stride, padding }, source = image) {
  const conv = mode === 'conv'
  const k = conv ? 3 : 2
  const p = conv ? padding : 0
  const size = source.length + p * 2
  const side = Math.floor((size - k) / stride) + 1
  const pixels = Array.from({ length: size ** 2 }, (_, i) => {
    const row = Math.floor(i / size) - p
    const col = i % size - p
    return source[row]?.[col] ?? 0
  })
  const cells = Array.from({ length: side ** 2 }, (_, i) => {
    const first = (Math.floor(i / side) * size + i % side) * stride
    const ids = Array.from({ length: k ** 2 }, (_, j) =>
      first + Math.floor(j / k) * size + j % k)
    const window = ids.map(j => pixels[j])
    const winner = window.indexOf(Math.max(...window))
    const weights = conv ? filters[kernel] : mode === 'max'
      ? window.map((_, j) => Number(j === winner)) : Array(4).fill(0.25)
    const value = window.reduce((sum, v, j) => sum + v * weights[j], 0)
    return { ids, window, value, weights }
  })
  return { pixels, size, side, k, p, cells }
}
