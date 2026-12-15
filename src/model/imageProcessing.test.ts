import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { sanitizeHook } from './hooks'
import {
  computeScaledDimensions,
  MAX_IMAGE_LONG_EDGE_PX,
  MAX_IMAGE_UPLOAD_BYTES,
  processUploadedImage,
  validateImageFile,
} from './imageProcessing'

describe('imageProcessing & Mystery Zoom sanitization', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('computes scaled dimensions capping the long edge at 1920px while preserving aspect ratio', () => {
    expect(computeScaledDimensions(3840, 2160)).toEqual({
      width: MAX_IMAGE_LONG_EDGE_PX,
      height: 1080,
    })
    expect(computeScaledDimensions(1500, 3000)).toEqual({
      width: 960,
      height: MAX_IMAGE_LONG_EDGE_PX,
    })
    expect(computeScaledDimensions(1200, 800)).toEqual({
      width: 1200,
      height: 800,
    })
  })

  it('validates image MIME type and 25 MB size cap', () => {
    expect(validateImageFile(new File(['a'], 'doc.pdf', { type: 'application/pdf' }))).toMatch(
      /unsupported file type/i,
    )
    const big = new File(['a'], 'huge.jpg', { type: 'image/jpeg' })
    Object.defineProperty(big, 'size', { value: MAX_IMAGE_UPLOAD_BYTES + 1 })
    expect(validateImageFile(big)).toMatch(/25 mb/i)
    expect(validateImageFile(new File(['GIF89a'], 'anim.gif', { type: 'image/gif' }))).toBeNull()
  })

  it('downscales oversized image to <=1920px, encodes WebP q=0.82, and falls back to JPEG q=0.82 if WebP is unsupported', async () => {
    const drawImage = vi.fn()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      imageSmoothingEnabled: false,
      imageSmoothingQuality: 'low',
      drawImage,
    } as unknown as CanvasRenderingContext2D)

    const toBlobSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'toBlob')
      .mockImplementationOnce((cb) => cb(new Blob(['webp'], { type: 'image/webp' })))
      // Second call: simulate browser returning image/png when webp unsupported -> triggers JPEG fallback
      .mockImplementationOnce((cb) => cb(new Blob(['png'], { type: 'image/png' })))
      .mockImplementationOnce((cb) => cb(new Blob(['jpeg'], { type: 'image/jpeg' })))

    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:mock'),
      revokeObjectURL: vi.fn(),
    })

    class MockImage {
      naturalWidth = 4000
      naturalHeight = 2000
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_val: string) {
        queueMicrotask(() => this.onload?.())
      }
    }
    vi.stubGlobal('Image', MockImage)

    const file = new File(['img'], 'photo.png', { type: 'image/png' })
    const webpResult = await processUploadedImage(file)
    expect(webpResult.type).toBe('image/webp')
    expect(toBlobSpy).toHaveBeenCalledWith(expect.any(Function), 'image/webp', 0.82)
    expect(drawImage).toHaveBeenCalledWith(expect.any(MockImage), 0, 0, 1920, 960)

    const jpegFallback = await processUploadedImage(file)
    expect(jpegFallback.type).toBe('image/jpeg')
    expect(toBlobSpy).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.82)
  })

  it('rejects base64 data URLs in Mystery Zoom sanitizeHook', () => {
    expect(
      sanitizeHook({
        id: 'h1',
        format: 'mystery-zoom',
        subject: 'Science',
        teaserLabel: 'Test',
        lessonTitle: 'Cells',
        revealSubtext: '',
        createdAt: '2026-12-15T00:00:00Z',
        timesPlayed: 0,
        image: { kind: 'upload', imageId: 'data:image/png;base64,AAA' },
        zoomMode: 'both',
        focalX: 50,
        focalY: 50,
        steps: 4,
      }),
    ).toBeNull()
  })
})
