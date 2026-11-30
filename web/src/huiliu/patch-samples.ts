/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/

/**
 * What the homepage patch bay shows for each client and endpoint: the request
 * a visitor can copy, and a sample reply. The reply is written here and never
 * comes from the network.
 */
export const PATCH_CLIENTS = [
  { id: 'curl', name: 'cURL' },
  { id: 'python', name: 'Python' },
  { id: 'node', name: 'Node.js' },
] as const

export const PATCH_ENDPOINTS = [
  { id: 'chat', method: 'POST', path: '/v1/chat/completions' },
  { id: 'images', method: 'POST', path: '/v1/images/generations' },
  { id: 'models', method: 'GET', path: '/v1/models' },
  {
    id: 'gemini',
    method: 'POST',
    path: '/v1beta/models/{model}:generateContent',
  },
] as const

export type PatchClient = (typeof PATCH_CLIENTS)[number]['id']
export type PatchEndpoint = (typeof PATCH_ENDPOINTS)[number]['id']

const MODEL = 'your-model-id'
const PROMPT = 'A banana on a blue table'

function curlSample(endpoint: PatchEndpoint, origin: string): string {
  const quoted = (path: string) =>
    `'${`${origin}${path}`.replaceAll("'", "'\\''")}'`
  const bearer = '  -H "Authorization: Bearer $RELAY_API_KEY"'
  const json = "  -H 'Content-Type: application/json'"

  if (endpoint === 'models') {
    return `curl -fsS ${quoted('/v1/models')} \\\n${bearer}`
  }
  if (endpoint === 'chat') {
    return `curl -fsSN ${quoted('/v1/chat/completions')} \\\n${bearer} \\\n${json} \\\n  -d '{\n    "model": "${MODEL}",\n    "stream": true,\n    "messages": [{"role": "user", "content": "Hello"}]\n  }'`
  }
  if (endpoint === 'images') {
    return `curl -fsS ${quoted('/v1/images/generations')} \\\n${bearer} \\\n${json} \\\n  -d '{\n    "model": "${MODEL}",\n    "prompt": "${PROMPT}"\n  }'`
  }
  return `curl -fsS ${quoted(`/v1beta/models/${MODEL}:generateContent`)} \\\n  -H "x-goog-api-key: $RELAY_API_KEY" \\\n${json} \\\n  -d '{\n    "contents": [{"parts": [{"text": "Hello"}]}]\n  }'`
}

function pythonSample(endpoint: PatchEndpoint, origin: string): string {
  if (endpoint === 'gemini') {
    return `import os\nimport requests\n\nresponse = requests.post(\n    ${JSON.stringify(`${origin}/v1beta/models/${MODEL}:generateContent`)},\n    headers={"x-goog-api-key": os.environ["RELAY_API_KEY"]},\n    json={"contents": [{"parts": [{"text": "Hello"}]}]},\n)\nresponse.raise_for_status()\nprint(response.json())`
  }

  const client = `import os\nfrom openai import OpenAI\n\nclient = OpenAI(\n    base_url=${JSON.stringify(`${origin}/v1`)},\n    api_key=os.environ["RELAY_API_KEY"],\n)\n`
  if (endpoint === 'models') {
    return `${client}print(client.models.list())`
  }
  if (endpoint === 'chat') {
    return `${client}stream = client.chat.completions.create(\n    model="${MODEL}",\n    messages=[{"role": "user", "content": "Hello"}],\n    stream=True,\n)\nfor chunk in stream:\n    print(chunk.choices[0].delta.content or "", end="")`
  }
  return `${client}image = client.images.generate(\n    model="${MODEL}",\n    prompt="${PROMPT}",\n)\nprint(image.data[0])`
}

function nodeSample(endpoint: PatchEndpoint, origin: string): string {
  if (endpoint === 'gemini') {
    return `const response = await fetch(\n  ${JSON.stringify(`${origin}/v1beta/models/${MODEL}:generateContent`)},\n  {\n    method: 'POST',\n    headers: {\n      'x-goog-api-key': process.env.RELAY_API_KEY,\n      'Content-Type': 'application/json',\n    },\n    body: JSON.stringify({\n      contents: [{ parts: [{ text: 'Hello' }] }],\n    }),\n  },\n)\nif (!response.ok) throw new Error(\`HTTP \${response.status}\`)\nconsole.log(await response.json())`
  }

  const client = `import OpenAI from 'openai'\n\nconst client = new OpenAI({\n  baseURL: ${JSON.stringify(`${origin}/v1`)},\n  apiKey: process.env.RELAY_API_KEY,\n})\n`
  if (endpoint === 'models') {
    return `${client}const models = await client.models.list()\nconsole.log(models.data)`
  }
  if (endpoint === 'chat') {
    return `${client}const stream = await client.chat.completions.create({\n  model: '${MODEL}',\n  messages: [{ role: 'user', content: 'Hello' }],\n  stream: true,\n})\nfor await (const chunk of stream) {\n  process.stdout.write(chunk.choices[0]?.delta?.content ?? '')\n}`
  }
  return `${client}const image = await client.images.generate({\n  model: '${MODEL}',\n  prompt: '${PROMPT}',\n})\nconsole.log(image.data[0])`
}

/** The request for `endpoint` written for `client`. `origin` has no trailing slash and no /v1. */
export function requestSample(
  client: PatchClient,
  endpoint: PatchEndpoint,
  origin: string
): string {
  if (client === 'curl') return curlSample(endpoint, origin)
  if (client === 'python') return pythonSample(endpoint, origin)
  return nodeSample(endpoint, origin)
}

/** A sample reply, one entry per line. `reply` is the sentence the model "says". */
export function responseSample(
  endpoint: PatchEndpoint,
  reply: string
): string[] {
  if (endpoint === 'models') {
    return [
      '{',
      '  "object": "list",',
      '  "data": [',
      `    { "id": "${MODEL}", "object": "model" }`,
      '  ]',
      '}',
    ]
  }
  if (endpoint === 'images') {
    return [
      '{',
      '  "created": 1796083200,',
      '  "data": [',
      '    { "b64_json": "iVBORw0KGgoAAAANSUhEUgAA…" }',
      '  ]',
      '}',
    ]
  }
  if (endpoint === 'gemini') {
    return [
      '{',
      '  "candidates": [',
      '    {',
      '      "content": {',
      '        "role": "model",',
      `        "parts": [{ "text": ${JSON.stringify(reply)} }]`,
      '      },',
      '      "finishReason": "STOP"',
      '    }',
      '  ]',
      '}',
    ]
  }

  // A streamed chat reply arrives in pieces: split the sentence into a few.
  const size = Math.max(1, Math.ceil(reply.length / 4))
  const pieces = reply.match(new RegExp(`[\\s\\S]{1,${size}}`, 'g')) ?? []
  return [
    'data: {"choices":[{"delta":{"role":"assistant"}}]}',
    ...pieces.map(
      (piece) =>
        `data: {"choices":[{"delta":{"content":${JSON.stringify(piece)}}}]}`
    ),
    'data: [DONE]',
  ]
}
