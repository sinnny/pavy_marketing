import assert from 'node:assert/strict'
import test from 'node:test'
import signals from '../../src/concepts/linen-signals.json' with { type: 'json' }
import { sampleAnswer } from './answers.ts'

test('each selected review signal answers the same shopper question and suggests a different topic', () => {
  for (const [key, { question }] of Object.entries(signals)) {
    const reply = sampleAnswer(question)
    assert.equal(reply.topic, key)
    assert.ok(reply.answer.trim())
    assert.ok(reply.followUpSuggestions.length > 0)
    assert.ok(!reply.followUpSuggestions.includes(question))
  }
})

test('an unrelated question explains the sample scope', () => {
  const reply = sampleAnswer('환불은 언제 되나요?')
  assert.equal(reply.topic, undefined)
  assert.ok(reply.answer.includes('샘플'))
})

test('the archive uses the selected verbatim review in the native reply', () => {
  for (const { question, quote } of Object.values(signals)) {
    const cited = sampleAnswer(question, true)
    assert.equal(cited.answer, `> ${quote}\n\n${sampleAnswer(question).answer}`)
  }
})
