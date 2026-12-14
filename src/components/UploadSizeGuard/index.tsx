'use client'

import { toast } from '@payloadcms/ui'
import React, { useEffect } from 'react'

import { MAX_UPLOAD_MB } from '@/collections/Media/uploadLimits'

const MAX_BYTES = MAX_UPLOAD_MB * 1024 * 1024

/**
 * Revisión en el navegador del peso de las fotos (admin).
 *
 * Escucha, antes que Payload (fase de captura en `document`), cuando eligen archivos con el botón
 * o los arrastran a la zona de carga. Si alguno pesa más de 1 MB, cancela la selección y muestra
 * el aviso, sin intentar subir nada. Así el equipo se entera al instante y no aparece el error
 * genérico de Vercel con archivos de más de 4.5 MB.
 *
 * La regla real vive en el servidor (Media/hooks/limitFileSize); esto solo adelanta el aviso.
 */
export const UploadSizeGuard: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  useEffect(() => {
    const rejectIfTooBig = (files: FileList | null | undefined) => {
      const tooBig = Array.from(files ?? []).filter((file) => file.size > MAX_BYTES)
      if (!tooBig.length) return false
      const list = tooBig
        .map((file) => `"${file.name}" (${(file.size / 1024 / 1024).toFixed(1)} MB)`)
        .join(', ')
      toast.error(
        `${tooBig.length === 1 ? 'La foto' : 'Las fotos'} ${list} ${tooBig.length === 1 ? 'pesa' : 'pesan'} más de ${MAX_UPLOAD_MB} MB, el máximo permitido. Redúcela antes de subirla (por ejemplo, en squoosh.app o tinypng.com).`,
        { duration: 10000 },
      )
      return true
    }

    const onChange = (event: Event) => {
      const input = event.target
      if (!(input instanceof HTMLInputElement) || input.type !== 'file') return
      if (rejectIfTooBig(input.files)) {
        event.stopImmediatePropagation()
        input.value = ''
      }
    }

    const onDrop = (event: DragEvent) => {
      if (rejectIfTooBig(event.dataTransfer?.files)) {
        event.preventDefault()
        event.stopImmediatePropagation()
      }
    }

    document.addEventListener('change', onChange, true)
    document.addEventListener('drop', onDrop, true)
    return () => {
      document.removeEventListener('change', onChange, true)
      document.removeEventListener('drop', onDrop, true)
    }
  }, [])

  return <>{children}</>
}
