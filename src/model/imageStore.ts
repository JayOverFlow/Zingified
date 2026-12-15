export const IMAGE_DB_NAME = 'zingified:images'
export const IMAGE_DB_VERSION = 1
export const IMAGE_STORE_NAME = 'images'

export class ImageStorageFullError extends Error {
  constructor(message = 'Storage full — export a Backup and delete unused Hooks') {
    super(message)
    this.name = 'ImageStorageFullError'
  }
}

export function createImageId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `img-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function openImageDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is not available in this environment.'))
  }
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IMAGE_DB_NAME, IMAGE_DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(IMAGE_STORE_NAME)) {
        db.createObjectStore(IMAGE_STORE_NAME)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Failed to open image store.'))
    req.onblocked = () => reject(new Error('Image store open was blocked.'))
  })
}

interface SerializedFallbackBlob {
  __idbBlobBytes: Uint8Array
  type: string
}

let canCloneBlobNatively: boolean | null = null

function supportsNativeBlobIdb(): boolean {
  if (canCloneBlobNatively !== null) return canCloneBlobNatively
  try {
    if (typeof Blob === 'undefined' || typeof structuredClone !== 'function') {
      canCloneBlobNatively = true
    } else {
      const cloned = structuredClone(new Blob([]))
      canCloneBlobNatively = cloned instanceof Blob
    }
  } catch {
    canCloneBlobNatively = true
  }
  return canCloneBlobNatively
}

async function readBlobBytes(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === 'function') {
    return new Uint8Array(await blob.arrayBuffer())
  }
  return await new Promise<Uint8Array>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(new Uint8Array(reader.result))
      } else {
        reject(new Error('Failed to read Blob bytes.'))
      }
    }
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read Blob bytes.'))
    reader.readAsArrayBuffer(blob)
  })
}

export async function putImageBlob(imageId: string, blob: Blob): Promise<void> {
  const valueToStore: Blob | SerializedFallbackBlob = supportsNativeBlobIdb()
    ? blob
    : {
        __idbBlobBytes: await readBlobBytes(blob),
        type: blob.type,
      }

  let db: IDBDatabase
  try {
    db = await openImageDb()
  } catch (err) {
    throw new ImageStorageFullError(
      err instanceof Error ? err.message : undefined,
    )
  }

  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(IMAGE_STORE_NAME, 'readwrite')
      const store = tx.objectStore(IMAGE_STORE_NAME)
      const req = store.put(valueToStore, imageId)

      req.onerror = () => {
        // Let tx.onerror / tx.onabort reject cleanly
      }
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        reject(new ImageStorageFullError())
      }
      tx.onabort = () => {
        db.close()
        reject(new ImageStorageFullError())
      }
    } catch {
      db.close()
      reject(new ImageStorageFullError())
    }
  })
}

function isBlobLike(value: unknown): value is Blob {
  if (typeof Blob !== 'undefined' && value instanceof Blob) return true
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<Blob>
  return (
    typeof candidate.size === 'number' &&
    typeof candidate.type === 'string' &&
    typeof candidate.arrayBuffer === 'function' &&
    typeof candidate.slice === 'function'
  )
}

export async function getImageBlob(imageId: string): Promise<Blob | null> {
  if (typeof indexedDB === 'undefined') return null
  let db: IDBDatabase | null = null
  try {
    db = await openImageDb()
    return await new Promise<Blob | null>((resolve) => {
      const tx = db!.transaction(IMAGE_STORE_NAME, 'readonly')
      const store = tx.objectStore(IMAGE_STORE_NAME)
      const req = store.get(imageId)
      req.onsuccess = () => {
        const res = req.result
        if (typeof Blob !== 'undefined' && res instanceof Blob) {
          resolve(res)
          return
        }
        if (
          res &&
          typeof res === 'object' &&
          '__idbBlobBytes' in res &&
          ArrayBuffer.isView((res as SerializedFallbackBlob).__idbBlobBytes)
        ) {
          const fallback = res as SerializedFallbackBlob
          resolve(
            new Blob([new Uint8Array(fallback.__idbBlobBytes)], {
              type: fallback.type,
            }),
          )
          return
        }
        if (isBlobLike(res)) {
          // Cross-realm Blob (e.g. fake-indexeddb in jsdom): normalize to local Blob
          void res
            .arrayBuffer()
            .then((buf) => resolve(new Blob([buf], { type: res.type })))
            .catch(() => resolve(null))
          return
        }
        resolve(null)
      }
      req.onerror = () => resolve(null)
    })
  } catch {
    return null
  } finally {
    db?.close()
  }
}

export async function deleteImageBlob(imageId: string): Promise<void> {
  if (typeof indexedDB === 'undefined') return
  let db: IDBDatabase | null = null
  try {
    db = await openImageDb()
    await new Promise<void>((resolve) => {
      const tx = db!.transaction(IMAGE_STORE_NAME, 'readwrite')
      tx.objectStore(IMAGE_STORE_NAME).delete(imageId)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
      tx.onabort = () => resolve()
    })
  } catch {
    // Best-effort cleanup
  } finally {
    db?.close()
  }
}

export async function listImageIds(): Promise<string[]> {
  if (typeof indexedDB === 'undefined') return []
  let db: IDBDatabase | null = null
  try {
    db = await openImageDb()
    return await new Promise<string[]>((resolve) => {
      const tx = db!.transaction(IMAGE_STORE_NAME, 'readonly')
      const req = tx.objectStore(IMAGE_STORE_NAME).getAllKeys()
      req.onsuccess = () => {
        const keys = Array.isArray(req.result)
          ? req.result.filter((k): k is string => typeof k === 'string')
          : []
        resolve(keys)
      }
      req.onerror = () => resolve([])
    })
  } catch {
    return []
  } finally {
    db?.close()
  }
}

export async function cloneImageBlob(
  sourceImageId: string,
  targetImageId = createImageId(),
): Promise<{ imageId: string; missingSource: boolean }> {
  const blob = await getImageBlob(sourceImageId)
  if (!blob) {
    return { imageId: targetImageId, missingSource: true }
  }
  await putImageBlob(targetImageId, blob)
  return { imageId: targetImageId, missingSource: false }
}

export async function sweepOrphanedImageBlobs(
  referencedIds: Set<string>,
): Promise<string[]> {
  const existingIds = await listImageIds()
  const orphans = existingIds.filter((id) => !referencedIds.has(id))
  if (orphans.length === 0) return []
  for (const id of orphans) {
    await deleteImageBlob(id)
  }
  return orphans
}

export async function clearAllImageBlobs(): Promise<void> {
  if (typeof indexedDB === 'undefined') return
  let db: IDBDatabase | null = null
  try {
    db = await openImageDb()
    await new Promise<void>((resolve) => {
      const tx = db!.transaction(IMAGE_STORE_NAME, 'readwrite')
      tx.objectStore(IMAGE_STORE_NAME).clear()
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
      tx.onabort = () => resolve()
    })
  } catch {
    // Best-effort clear for tests/reset
  } finally {
    db?.close()
  }
}
