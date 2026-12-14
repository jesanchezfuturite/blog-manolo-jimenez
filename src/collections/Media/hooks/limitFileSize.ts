import { APIError, type CollectionBeforeOperationHook } from 'payload'

import { MAX_UPLOAD_MB } from '../uploadLimits'

const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024

/**
 * Rechaza en el admin los archivos de más de 1 MB (petición de la usuaria, 2026-12-14).
 *
 * Se revisa el archivo ORIGINAL, antes de que Payload lo optimice (ver `resizeOptions` en Medios).
 * Las fotos de celular suelen pesar 2–5 MB: el equipo debe reducirlas antes de subirlas.
 *
 * Solo aplica a lo que llega por el admin o la API (REST/GraphQL). Los scripts del servidor
 * (Local API, como el importador de WordPress) quedan fuera: ellos ya optimizan cada foto.
 *
 * El admin además avisa en el navegador antes de subir (components/UploadSizeGuard).
 */
export const limitFileSize: CollectionBeforeOperationHook = ({ operation, req }) => {
  if (operation !== 'create' || !req.file || req.payloadAPI === 'local') return

  if (req.file.size > MAX_UPLOAD_BYTES) {
    const sizeMb = (req.file.size / 1024 / 1024).toFixed(1)
    throw new APIError(
      `La foto pesa ${sizeMb} MB y el máximo es ${MAX_UPLOAD_MB} MB. Redúcela antes de subirla (por ejemplo, en squoosh.app o tinypng.com) e inténtalo de nuevo.`,
      400,
      null,
      true,
    )
  }
}
