import type { CollectionConfig } from 'payload'

import {
  FixedToolbarFeature,
  InlineToolbarFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'
import path from 'path'
import { fileURLToPath } from 'url'

import { anyone } from '../../access/anyone'
import { authenticated } from '../../access/authenticated'
import { limitFileSize } from './hooks/limitFileSize'
import { preventFileReplacement } from './hooks/preventFileReplacement'
import { MAX_UPLOAD_MB } from './uploadLimits'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

/**
 * Biblioteca de imágenes y archivos.
 * Los archivos se guardan en `public/media` y se generan varios tamaños
 * para servir siempre la imagen más ligera posible (tarjetas, hero, redes sociales).
 */
export const Media: CollectionConfig = {
  slug: 'media',
  labels: {
    singular: 'Archivo',
    plural: 'Medios',
  },
  admin: {
    group: 'Contenido',
    description:
      `Peso máximo por foto: ${MAX_UPLOAD_MB} MB. ` +
      'Cada foto se comparte entre todas las secciones que la usan. Para cambiar la foto de una sola sección, sube un archivo nuevo desde esa sección; el archivo de una foto existente no se puede reemplazar.',
  },
  hooks: {
    beforeOperation: [limitFileSize, preventFileReplacement],
  },
  folders: true,
  access: {
    create: authenticated,
    delete: authenticated,
    read: anyone,
    update: authenticated,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      label: 'Texto alternativo',
      // Obligatorio: accesibilidad (lectores de pantalla) y SEO de imágenes
      required: true,
      admin: {
        description:
          'Describe lo que se ve en la imagen, p. ej. "El gobernador inaugura la clínica en Torreón".',
      },
    },
    {
      name: 'credit',
      type: 'text',
      label: 'Crédito fotográfico',
      admin: {
        description: 'Opcional. Ej. "Foto: Comunicación Social".',
      },
    },
    {
      // URL original de la foto en el sitio anterior (WordPress). La usa el importador para
      // no subir dos veces la misma foto. No se muestra en el admin.
      name: 'sourceUrl',
      type: 'text',
      index: true,
      admin: {
        hidden: true,
      },
    },
    {
      name: 'caption',
      type: 'richText',
      label: 'Pie de foto',
      editor: lexicalEditor({
        features: ({ rootFeatures }) => {
          return [...rootFeatures, FixedToolbarFeature(), InlineToolbarFeature()]
        },
      }),
    },
  ],
  upload: {
    // Upload to the public/media directory in Next.js making them publicly accessible even outside of Payload
    staticDir: path.resolve(dirname, '../../../public/media'),
    adminThumbnail: 'thumbnail',
    focalPoint: true,
    // Toda foto que se sube se optimiza antes de guardarse: máx. 1600 px de ancho (las chicas no
    // se agrandan) y formato WebP calidad 80. Una foto de celular de varios MB queda en ~100-300 KB.
    // Igual que el importador de WordPress (scripts/import-wordpress.ts → optimizeImage).
    resizeOptions: { width: 1600, withoutEnlargement: true },
    formatOptions: { format: 'webp', options: { quality: 80 } },
    // Solo la miniatura del admin. El sitio no usa copias de otros tamaños: Next.js reduce cada
    // foto al vuelo a partir del original. Menos copias = menos archivos en Vercel Blob (el plan
    // gratuito limita las subidas al mes: cada copia cuenta como una).
    imageSizes: [
      {
        name: 'thumbnail',
        width: 300,
      },
    ],
  },
}
