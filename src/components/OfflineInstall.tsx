import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import type { LanguageCode } from '../i18n'

type Catalog = { media: string[]; bytes: number; cacheName: string }
type State = { catalog?: Catalog; status: 'idle' | 'running' | 'done' | 'error'; percent: number }
const copy = {
  en: ['Save for offline play', 'Offline ready', 'Retry download'],
  zh: ['下载离线资源', '离线资源就绪', '重新下载'],
  ja: ['オフライン保存', 'オフライン準備完了', '再試行'],
  ko: ['오프라인 저장', '오프라인 준비 완료', '다운로드 재시도'],
}
let state: State = {status: 'idle', percent: 0}
const subscribers = new Set<(next: State) => void>()
function update(next: State) {
  state = next
  for (const listener of subscribers) listener(state)
}

// Keep one resumable installation alive when Settings is closed and reopened.
async function install(catalog: Catalog) {
  if (state.status === 'running') return
  update({ catalog, status: 'running', percent: 0 })
  try {
    const cache = await caches.open(catalog.cacheName)
    const pending = catalog.media.slice()
    let done = 0
    const tasks = Array.from({ length: 4 }, async () => {
      while (pending.length) {
        const url = pending.pop()!
        if (!await cache.match(url)) {
          const response = await fetch(url)
          if (response.status !== 200 || response.headers.get('content-type')?.includes('text/html')) throw new Error('Media unavailable')
          await cache.put(url, response)
        }
        const percent = Math.floor(++done * 100 / catalog.media.length)
        if (percent !== state.percent) update({ catalog, status: 'running', percent })
      }
    })
    const result = await Promise.allSettled(tasks)
    if (result.some(r => r.status === 'rejected')) throw new Error('Incomplete download')
    const entries = new Set((await cache.keys()).map(r => r.url))
    if (!catalog.media.every(path => entries.has(new URL(path, document.baseURI).href))) throw new Error('Insufficient browser storage')
    for (const name of await caches.keys()) {
      if (name.startsWith('breakwing-media-') && name !== catalog.cacheName) await caches.delete(name)
    }
    update({ catalog, status: 'done', percent: 100 })
  } catch {
    update({ catalog, status: 'error', percent: 0 })
  }
}

export function OfflineInstall({ language }: { language: LanguageCode }) {
  const [current, setCurrent] = useState(state)
  useEffect(() => {
    if (Capacitor.isNativePlatform() || !('serviceWorker' in navigator) || !('caches' in window) || !import.meta.env.PROD) return
    subscribers.add(setCurrent)
    if (!state.catalog) void navigator.serviceWorker.ready.then(async () => {
      const catalog: Catalog = await (await fetch('offline-files.json')).json()
      if (!catalog.media.length || state.catalog) return
      const cache = await caches.open(catalog.cacheName)
      const stored = new Set((await cache.keys()).map(r => r.url))
      const ready = catalog.media.every(path => stored.has(new URL(path, document.baseURI).href))
      if (!state.catalog) update({ catalog, status: ready ? 'done' : 'idle', percent: ready ? 100 : 0 })
    }).catch(() => { /* The embedded player may disallow browser storage. */ })
    return () => { subscribers.delete(setCurrent) }
  }, [])
  const {catalog, status, percent} = current
  if (!catalog) return null
  const text = copy[language]
  return <button className="trial-button" type="button" disabled={status === 'running' || status === 'done'} onClick={() => void install(catalog)}>
    {status === 'done' ? text[1] : status === 'error' ? text[2] : text[0]} · {status === 'running' ? percent + '%' : Math.ceil(catalog.bytes / 1e6) + ' MB'}
  </button>
}
