import { useState } from 'react'
import { Camera, Trash2 } from 'lucide-react'
import { useI18n } from '../lib/i18n'
import type { AppState } from '../types'
import { Field } from './shared'
import { isOnlineConfigured, supabase } from '../lib/supabase'
import { TwoFactorSettings } from './TwoFactorSettings'

export function ProfileView({ state, email, onSave }: {
  state: AppState
  email: string
  onSave: (profile: { name: string; phone: string; photo?: string }) => void
}) {
  const { t } = useI18n()
  const [name, setName] = useState(state.profile?.name ?? '')
  const [phone, setPhone] = useState(state.profile?.phone ?? '')
  const [photo, setPhoto] = useState(state.profile?.photo)
  const [saved, setSaved] = useState(false)

  const pickPhoto = (file?: File) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const image = new Image()
      image.onload = () => {
        const size = 256
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const context = canvas.getContext('2d')
        if (!context) { setPhoto(String(reader.result)); return }
        const scale = Math.max(size / image.width, size / image.height)
        const width = image.width * scale
        const height = image.height * scale
        context.drawImage(image, (size - width) / 2, (size - height) / 2, width, height)
        setPhoto(canvas.toDataURL('image/jpeg', 0.85))
      }
      image.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="page">
      <section className="panel">
        <h2>{t('My profile')}</h2>
        <p>{t('Your personal details. Company settings are separate and managed by the owner.')}</p>
        <div className="team-owner-row">
          {photo
            ? <img src={photo} alt="" className="avatar" style={{ objectFit: 'cover' }} />
            : <span className="avatar">{(name || '?').slice(0, 2).toUpperCase()}</span>}
          <span>
            <label className="secondary-button" style={{ cursor: 'pointer' }}>
              <Camera size={15} /> {t('Add my photo')}
              <input type="file" accept="image/*" hidden onChange={(event) => pickPhoto(event.target.files?.[0])} />
            </label>
            {photo ? (
              <button type="button" className="ghost-button" onClick={() => setPhoto(undefined)}>
                <Trash2 size={15} /> {t('Remove photo')}
              </button>
            ) : null}
          </span>
        </div>
        <Field label={t('Employee name')}>
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder={t('Your name')} />
        </Field>
        <Field label={t('Work phone')}>
          <input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+1 (555) 000-0000" />
        </Field>
        <Field label={t('Email')}>
          <input value={email} disabled />
        </Field>
        <button type="button" className="primary-button" onClick={() => { onSave({ name: name.trim(), phone: phone.trim(), photo }); setSaved(true) }}>
          {t('Save profile')}
        </button>
        {saved ? <p className="fine-print" role="status">{t('Profile saved.')}</p> : null}
        <div className="inline-actions" style={{ marginTop: 18 }}>
          <button type="button" className="secondary-button" onClick={() => { void supabase?.auth.signOut().then(() => window.location.assign('https://www.crushthequote.com/')) }}>{t('Sign out')}</button>
        </div>
      </section>
      {isOnlineConfigured ? <TwoFactorSettings /> : null}
    </div>
  )
}
