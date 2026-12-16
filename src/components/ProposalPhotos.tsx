import { Camera, ImagePlus, Trash2 } from 'lucide-react'
import { useI18n } from '../lib/i18n'
import type { LineItem, ProposalPhoto } from '../types'
import { Field, uid } from './shared'
import { uploadImageDataUrl } from '../lib/storage'

async function fileToPhoto(file: File): Promise<ProposalPhoto> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
  const resized = await new Promise<string>((resolve) => {
    const image = new Image()
    image.onload = () => {
      const max = 1200
      const scale = Math.min(1, max / Math.max(image.width, image.height))
      if (scale === 1 && file.size < 700000) return resolve(dataUrl)
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(image.width * scale)
      canvas.height = Math.round(image.height * scale)
      const context = canvas.getContext('2d')
      if (!context) return resolve(dataUrl)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/jpeg', 0.82))
    }
    image.onerror = () => resolve(dataUrl)
    image.src = dataUrl
  })
  return {
    id: uid('photo'),
    dataUrl: (await uploadImageDataUrl(resized, 'photos')) ?? resized,
    caption: '',
    kind: 'reference',
  }
}

export function ProposalPhotoManager({
  photos,
  onChange,
  items = [],
  library = [],
  onLibraryChange,
}: {
  photos: ProposalPhoto[]
  onChange: (photos: ProposalPhoto[]) => void
  items?: LineItem[]
  library?: ProposalPhoto[]
  onLibraryChange?: (photos: ProposalPhoto[]) => void
}) {
  const { t } = useI18n()
  return (
    <div className="photo-manager span-two">
      <div className="section-title">
        <Camera size={21} />
        <div>
          <h3>{t('Proposal photos')}</h3>
          <p>{t('Show previous work, inspiration, before and after. Photos appear in the proposal and PDF.')}</p>
        </div>
      </div>
      <label className="photo-upload">
        <ImagePlus size={22} />
        <span>
          <strong>{t('Add photos')}</strong>
          <small>{t('From phone or computer. Up to 8 photos.')}</small>
        </span>
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={async (event) => {
            const files = Array.from(event.target.files ?? []).slice(0, 8 - photos.length)
            if (!files.length) return
            const next = await Promise.all(files.map(fileToPhoto))
            onChange([...photos, ...next].slice(0, 8))
            event.target.value = ''
          }}
        />
      </label>
      {library.length ? <div className="photo-library"><strong>{t('Photo library')}</strong><div>{library.map((photo) => <button key={photo.id} className="library-photo" disabled={photos.length >= 8} onClick={() => onChange([...photos, { ...photo, id: uid('photo') }].slice(0, 8))}><img src={photo.dataUrl} alt={photo.caption || t('Library photo')} /><span>{t('Use photo')}</span></button>)}</div></div> : null}
      {photos.length ? (
        <div className="photo-editor-grid">
          {photos.map((photo) => (
            <article className="photo-editor-card" key={photo.id}>
              <img src={photo.dataUrl} alt={photo.caption || t('Proposal photo')} />
              <Field label={t('Photo type')}>
                <select
                  value={photo.kind}
                  onChange={(event) =>
                    onChange(
                      photos.map((item) =>
                        item.id === photo.id
                          ? { ...item, kind: event.target.value as ProposalPhoto['kind'] }
                          : item,
                      ),
                    )
                  }
                >
                  <option value="reference">{t('Previous work')}</option>
                  <option value="inspiration">{t('How it could look')}</option>
                  <option value="before">{t('Before')}</option>
                  <option value="after">{t('After')}</option>
                </select>
              </Field>
              <Field label={t('Link to item')}>
                <select value={photo.itemId ?? ''} onChange={(event) => onChange(photos.map((item) => item.id === photo.id ? { ...item, itemId: event.target.value || undefined } : item))}>
                  <option value="">{t('Whole proposal')}</option>
                  {items.filter((item) => item.description).map((item) => <option key={item.id} value={item.id}>{item.description}</option>)}
                </select>
              </Field>
              <Field label={t('Caption')}>
                <input
                  value={photo.caption}
                  placeholder={t('Example: Similar kitchen completed last month')}
                  onChange={(event) =>
                    onChange(
                      photos.map((item) =>
                        item.id === photo.id ? { ...item, caption: event.target.value } : item,
                      ),
                    )
                  }
                />
              </Field>
              {onLibraryChange ? <button className="text-button" onClick={() => onLibraryChange([{ ...photo, id: uid('library-photo'), itemId: undefined }, ...library].slice(0, 24))}>{t('Save to photo library')}</button> : null}
              <button
                className="text-button danger"
                onClick={() => onChange(photos.filter((item) => item.id !== photo.id))}
              >
                <Trash2 size={16} /> {t('Remove photo')}
              </button>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export function ProposalPhotoGallery({ photos }: { photos?: ProposalPhoto[] }) {
  const { t } = useI18n()
  if (!photos?.length) return null
  const kindLabel = {
    reference: t('Previous work'),
    inspiration: t('How it could look'),
    before: t('Before'),
    after: t('After'),
  }
  return (
    <section className="proposal-section">
      <h2>{t('See the result')}</h2>
      <p>{t('Real references so you can picture the finished work.')}</p>
      <div className="proposal-photo-grid">
        {photos.map((photo) => (
          <figure className="proposal-photo" key={photo.id}>
            <img src={photo.dataUrl} alt={photo.caption || kindLabel[photo.kind]} />
            <figcaption>
              <strong>{kindLabel[photo.kind]}</strong>
              {photo.caption ? <span>{photo.caption}</span> : null}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
