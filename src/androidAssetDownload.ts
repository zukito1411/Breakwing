import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import { getCommandText } from './commandText'
import { getInitialLanguage } from './i18n'

const assets = registerPlugin<{
  status(): Promise<{ ready: boolean; bytes: number; available: number; required: number }>
  prepare(options: { wifiOnly: boolean }): Promise<void>
  addListener(name: 'progress', listener: (progress: { done: number; total: number }) => void): Promise<PluginListenerHandle>
}>('GameAssets')

export async function prepareAndroidAssets() {
  if (Capacitor.getPlatform() !== 'android') return
  const status = await assets.status().catch(() => null)
  if (status?.ready) return

  const language = getInitialLanguage()
  const text = getCommandText(language)
  const format = new Intl.NumberFormat(language, { maximumFractionDigits: 1 })
  const size = (bytes: number) => `${format.format(bytes / 1_000_000)} MB`
  const panel = document.createElement('section')
  panel.className = 'startup-error startup-download'
  panel.setAttribute('aria-label', text.gameFiles)
  const message = document.createElement('p')
  message.setAttribute('aria-live', 'polite')
  const progress = document.createElement('progress')
  progress.setAttribute('aria-label', text.download)
  progress.hidden = true
  const button = document.createElement('button')
  button.type = 'button'
  const [wifiLabel, needLabel, freeLabel, retryWifi] = {
    en: ['Wi-Fi only', 'Storage needed', 'Available', 'Connect to Wi-Fi to resume.'],
    ja: ['Wi-Fi のみ', '必要な容量', '空き容量', 'Wi-Fi に接続して再開してください。'],
    zh: ['仅限 Wi-Fi', '所需空间', '可用空间', '请连接 Wi-Fi 后继续。'],
    ko: ['Wi-Fi만 사용', '필요 공간', '여유 공간', 'Wi-Fi에 연결한 후 다시 시도하세요.'],
  }[language]
  const wifi = document.createElement('input')
  wifi.type = 'checkbox'
  try { wifi.checked = localStorage.getItem('breakwing-wifi-only') === 'yes' } catch { /* optional preference */ }
  const choice = document.createElement('label')
  choice.style.cssText = 'display:flex;align-items:center;justify-content:center;min-height:44px;gap:8px;color:white'
  choice.append(wifi, wifiLabel)
  const space = document.createElement('small')
  const showSpace = (info: {required: number; available: number}) => {
    space.textContent = needLabel + ' ' + size(info.required) + ' · ' + freeLabel + ' ' + size(info.available)
  }
  if (status) showSpace(status)
  panel.append(message, space, progress, choice, button)
  let start = 0
  let baseline = 0

  let downloadBytes = status?.bytes
  let listener: PluginListenerHandle | undefined
  const showPrompt = () => {
    message.textContent = downloadBytes === undefined ? text.assetCheckFailed : text.assetDownloadDetail.replace('{size}', size(downloadBytes))
    button.textContent = downloadBytes === undefined ? text.retry : text.download
  }
  showPrompt()
  const splash = document.getElementById('startup-splash')!
  splash.classList.add('is-downloading')
  splash.append(panel)
  try {
    await new Promise<void>(resolve => {
      button.onclick = async () => {
        button.disabled = true
        try {
          const current = await assets.status()
          if (current.ready) { resolve(); return }
          showSpace(current)
          if (current.available < current.required) throw new Error('GAME_STORAGE')
          if (downloadBytes === undefined) {
            downloadBytes = current.bytes
            showPrompt()
            return
          }
          try { localStorage.setItem('breakwing-wifi-only', wifi.checked ? 'yes' : 'no') } catch { /* optional */ }
          wifi.disabled = true
          start = 0
          progress.hidden = false
          progress.max = downloadBytes || 1
          progress.removeAttribute('value')
          message.textContent = text.download
          listener ??= await assets.addListener('progress', ({ done, total }) => {
            progress.max = total || 1
            progress.value = done
            if (!start) { start = performance.now(); baseline = done }
            const elapsed = (performance.now() - start) / 1000
            const eta = elapsed > 3 && done > baseline && done < total ? Math.ceil((total - done) * elapsed / (done - baseline)) : 0
            message.textContent = size(done) + ' / ' + size(total) + (eta ? ' · ~' + Math.floor(eta / 60) + ':' + String(eta % 60).padStart(2, '0') : '')
          })
          await assets.prepare({ wifiOnly: wifi.checked })
          resolve()
        } catch (error) {
          progress.hidden = true
          message.textContent = String(error).includes('GAME_WIFI') ? retryWifi
            : String(error).includes('GAME_STORAGE') ? needLabel + ' · ' + text.retry
            : downloadBytes === undefined ? text.assetCheckFailed : text.assetDownloadFailed
          button.textContent = text.retry
        } finally {
          wifi.disabled = false
          button.disabled = false
        }
      }
    })
  } finally {
    panel.remove()
    splash.classList.remove('is-downloading')
    await listener?.remove().catch(() => {})
  }
}
