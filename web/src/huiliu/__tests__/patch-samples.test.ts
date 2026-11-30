/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { describe, expect, it } from 'vitest'

import {
  PATCH_CLIENTS,
  PATCH_ENDPOINTS,
  requestSample,
  responseSample,
} from '../patch-samples'

const ORIGIN = 'https://relay.test'

describe('requestSample', () => {
  it('addresses every request to the configured origin', () => {
    for (const client of PATCH_CLIENTS) {
      for (const endpoint of PATCH_ENDPOINTS) {
        const sample = requestSample(client.id, endpoint.id, ORIGIN)
        const hosts = sample.match(/https?:\/\/[^/'"\s]+/g) ?? []

        expect(hosts.length).toBeGreaterThan(0)
        expect(new Set(hosts)).toEqual(new Set([ORIGIN]))
      }
    }
  })

  it('reads the key from the environment and never prints one', () => {
    for (const client of PATCH_CLIENTS) {
      for (const endpoint of PATCH_ENDPOINTS) {
        const sample = requestSample(client.id, endpoint.id, ORIGIN)

        expect(sample).toContain('RELAY_API_KEY')
        expect(sample).not.toMatch(/sk-[A-Za-z0-9]/)
      }
    }
  })

  it('sends the Gemini format with the Gemini key header', () => {
    for (const client of PATCH_CLIENTS) {
      const sample = requestSample(client.id, 'gemini', ORIGIN)

      expect(sample).toContain(':generateContent')
      expect(sample).toContain('x-goog-api-key')
      expect(sample).not.toContain('Authorization')
    }
  })

  it('keeps a quote in the address from ending the cURL argument', () => {
    const sample = requestSample('curl', 'models', "https://relay.test/it's")

    expect(sample).toContain("'https://relay.test/it'\\''s/v1/models'")
  })
})

describe('responseSample', () => {
  it('streams the chat reply in pieces that add up to the sentence', () => {
    for (const reply of ['The line is connected.', '线接上了。', 'A']) {
      const lines = responseSample('chat', reply)
      const pieces = lines
        .filter((line) => line.includes('"content"'))
        .map(
          (line) =>
            JSON.parse(line.replace(/^data: /, '')).choices[0].delta.content
        )

      expect(pieces.join('')).toBe(reply)
      expect(lines.at(-1)).toBe('data: [DONE]')
    }
  })

  it('returns valid JSON for the endpoints that answer in one piece', () => {
    for (const endpoint of ['models', 'gemini'] as const) {
      const body = responseSample(endpoint, 'He said "hi"').join('\n')

      expect(() => JSON.parse(body)).not.toThrow()
    }
  })
})
