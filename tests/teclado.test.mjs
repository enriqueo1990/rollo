import test from 'node:test'
import assert from 'node:assert/strict'
import { medidas } from '../src/lib/teclado.js'

test('con el teclado abierto, el chat ocupa lo que queda a la vista', () => {
  assert.deepEqual(medidas(812, { height: 470.4, pageTop: 290.6, scale: 1 }), { alto: 470, corre: 291 })
})
test('sin teclado no se toca la altura, aunque aparezcan las barras del navegador', () => {
  assert.equal(medidas(812, { height: 812, pageTop: 0, scale: 1 }), null)
  assert.equal(medidas(812, { height: 730, pageTop: 0, scale: 1 }), null)
})
test('ampliar la página con los dedos no es un teclado', () => {
  assert.equal(medidas(812, { height: 406, pageTop: 100, scale: 2 }), null)
})
