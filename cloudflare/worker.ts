interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>
  }
}

interface AudioUpload {
  file: File
  fieldName: string
}

const SUPPORTED_AUDIO_TYPES = new Set([
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
])

const MAX_FILE_SIZE = 50 * 1024 * 1024
const MAX_COMPARISON_SIZE = 90 * 1024 * 1024

function jsonResponse(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  })
}

function errorResponse(message: string, status: number): Response {
  return jsonResponse({ detail: message }, status)
}

function getUpload(value: FormDataEntryValue | null, fieldName: string): AudioUpload | Response {
  if (!(value instanceof File) || value.size === 0) {
    return errorResponse(`A non-empty ${fieldName} audio file is required.`, 400)
  }
  if (!SUPPORTED_AUDIO_TYPES.has(value.type)) {
    return errorResponse(`Unsupported ${fieldName} file type. Please use WAV, MP3, or M4A.`, 415)
  }
  if (value.size > MAX_FILE_SIZE) {
    return errorResponse(`${fieldName} file is too large. Maximum size is 50MB.`, 413)
  }
  return { file: value, fieldName }
}

function isResponse(value: AudioUpload | Response): value is Response {
  return value instanceof Response
}

async function getFormData(request: Request): Promise<FormData | Response> {
  try {
    return await request.formData()
  } catch {
    return errorResponse('The request must contain a valid multipart audio form.', 400)
  }
}

function createAnalysis(file: File): Record<string, unknown> {
  const syntheticProbability = Math.round(Math.random() * 100) / 100
  const genuineProbability = Math.round((1 - syntheticProbability) * 100) / 100
  const uncertainty = Math.round(Math.abs(0.5 - syntheticProbability) * 200) / 100

  return {
    id: crypto.randomUUID(),
    filename: file.name,
    created_at: new Date().toISOString(),
    synthetic_probability: syntheticProbability,
    genuine_probability: genuineProbability,
    uncertainty,
    verdict: syntheticProbability > 0.65
      ? 'synthetic'
      : genuineProbability > 0.65
        ? 'genuine'
        : 'uncertain',
    model_version: 'demo-random-v1',
    processing_time_ms: 0,
    audio_duration_seconds: Math.round((file.size / 128000) * 100) / 100,
    file_size_bytes: file.size,
  }
}

function createComparison(referenceFile: File, testFile: File): Record<string, unknown> {
  const similarityScore = Math.round(Math.random() * 10000) / 10000

  return {
    id: crypto.randomUUID(),
    reference_filename: referenceFile.name,
    test_filename: testFile.name,
    created_at: new Date().toISOString(),
    similarity_score: similarityScore,
    confidence: Math.round(Math.abs(similarityScore - 0.5) * 200) / 100,
    verdict: similarityScore > 0.7
      ? 'same_speaker'
      : similarityScore < 0.3
        ? 'different_speaker'
        : 'uncertain',
    model_version: 'demo-random-v1',
    processing_time_ms: 0,
  }
}

async function handleAnalysis(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return errorResponse('Method not allowed.', 405)
  }

  const formData = await getFormData(request)
  if (formData instanceof Response) return formData

  const upload = getUpload(formData.get('file'), 'audio')
  if (isResponse(upload)) return upload

  return jsonResponse(createAnalysis(upload.file))
}

async function handleComparison(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return errorResponse('Method not allowed.', 405)
  }

  const formData = await getFormData(request)
  if (formData instanceof Response) return formData

  const referenceUpload = getUpload(formData.get('reference_file'), 'reference')
  if (isResponse(referenceUpload)) return referenceUpload

  const testUpload = getUpload(formData.get('test_file'), 'test')
  if (isResponse(testUpload)) return testUpload

  if (referenceUpload.file.size + testUpload.file.size > MAX_COMPARISON_SIZE) {
    return errorResponse('The two recordings must total no more than 90MB.', 413)
  }

  return jsonResponse(createComparison(referenceUpload.file, testUpload.file))
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url)

    if (pathname === '/health') {
      return request.method === 'GET'
        ? jsonResponse({ status: 'healthy', mode: 'demo' })
        : errorResponse('Method not allowed.', 405)
    }

    if (pathname === '/api/analyse') {
      return handleAnalysis(request)
    }

    if (pathname === '/api/compare') {
      return handleComparison(request)
    }

    if (pathname === '/api/history') {
      return request.method === 'GET'
        ? jsonResponse({ data: [], error: null, storage: 'browser-local' })
        : errorResponse('Method not allowed.', 405)
    }

    return env.ASSETS.fetch(request)
  },
}
