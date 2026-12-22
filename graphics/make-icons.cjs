// Draws every icon from one mark: two rounded bars, a pause (فاصل).
// Run: npx electron graphics/make-icons.cjs   (macOS, uses iconutil)
const { app, BrowserWindow } = require('electron')
const { mkdirSync, writeFileSync, rmSync } = require('node:fs')
const { execFileSync } = require('node:child_process')
const { join } = require('node:path')
const os = require('node:os')

const root = join(__dirname, '..')
const tray = join(root, 'app/images/app-icons')
const NAVY = '#0A0E27'
const WHITE = '#FFFFFF'
const BLACK = '#000000'

// runs in the page; all numbers are fractions of the canvas
function draw ({ width, height, plate, bars, hollow, scale, inset }) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  const ctx = canvas.getContext('2d')
  const size = Math.min(width, height)
  if (plate && inset === undefined) {
    ctx.fillStyle = plate
    ctx.fillRect(0, 0, width, height)
  } else if (plate) {
    ctx.fillStyle = plate
    ctx.beginPath()
    ctx.roundRect(size * inset, size * inset, size * (1 - 2 * inset), size * (1 - 2 * inset), size * (1 - 2 * inset) * 0.22)
    ctx.fill()
  }
  const w = size * 0.16 * scale
  const h = size * 0.5 * scale
  const gap = size * 0.13 * scale
  const line = Math.max(1, size * 0.05 * scale)
  for (const x of [width / 2 - gap / 2 - w, width / 2 + gap / 2]) {
    ctx.beginPath()
    if (hollow) {
      ctx.roundRect(x + line / 2, (height - h) / 2 + line / 2, w - line, h - line, w / 2)
      ctx.strokeStyle = bars
      ctx.lineWidth = line
      ctx.stroke()
    } else {
      ctx.roundRect(x, (height - h) / 2, w, h, w / 2)
      ctx.fillStyle = bars
      ctx.fill()
    }
  }
  return { png: canvas.toDataURL('image/png'), rgba: Array.from(ctx.getImageData(0, 0, width, height).data) }
}

function ico (images) {
  const header = Buffer.alloc(6 + 16 * images.length)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)
  let offset = header.length
  images.forEach(([size, png], i) => {
    const at = 6 + 16 * i
    header.writeUInt8(size % 256, at)
    header.writeUInt8(size % 256, at + 1)
    header.writeUInt16LE(1, at + 4)
    header.writeUInt16LE(32, at + 6)
    header.writeUInt32LE(png.length, at + 8)
    header.writeUInt32LE(offset, at + 12)
    offset += png.length
  })
  return Buffer.concat([header, ...images.map(([, png]) => png)])
}

function bmp (width, height, rgba) {
  const stride = Math.ceil(width * 3 / 4) * 4
  const out = Buffer.alloc(54 + stride * height)
  out.write('BM')
  out.writeUInt32LE(out.length, 2)
  out.writeUInt32LE(54, 10)
  out.writeUInt32LE(40, 14)
  out.writeInt32LE(width, 18)
  out.writeInt32LE(height, 22)
  out.writeUInt16LE(1, 26)
  out.writeUInt16LE(24, 28)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const from = (y * width + x) * 4
      const to = 54 + (height - 1 - y) * stride + x * 3
      out[to] = rgba[from + 2]
      out[to + 1] = rgba[from + 1]
      out[to + 2] = rgba[from]
    }
  }
  return out
}

app.setPath('userData', join(os.tmpdir(), 'fasil-icons'))
app.whenReady().then(async () => {
  app.dock?.hide()
  const win = new BrowserWindow({ show: false })
  await win.loadURL('about:blank')
  const render = (options) => win.webContents.executeJavaScript(`(${draw})(${JSON.stringify(options)})`)
  const png = async (width, options) => Buffer.from(
    (await render({ width, height: width, scale: 1, ...options })).png.split(',')[1], 'base64')

  // application icon
  const appIcon = { plate: NAVY, bars: WHITE, inset: 0.098 }
  const iconset = join(os.tmpdir(), 'fasil.iconset')
  mkdirSync(iconset, { recursive: true })
  for (const size of [16, 32, 128, 256, 512]) {
    writeFileSync(join(iconset, `icon_${size}x${size}.png`), await png(size, appIcon))
    writeFileSync(join(iconset, `icon_${size}x${size}@2x.png`), await png(size * 2, appIcon))
  }
  execFileSync('iconutil', ['-c', 'icns', iconset, '-o', join(root, 'build/icon.icns')])
  rmSync(iconset, { recursive: true })
  const sizes = []
  for (const size of [16, 24, 32, 48, 64, 128, 256]) sizes.push([size, await png(size, { ...appIcon, inset: 0.02 })])
  writeFileSync(join(root, 'build/icon.ico'), ico(sizes))
  writeFileSync(join(root, 'app/images/icon.svg'),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="2" y="2" width="96" height="96" rx="21" fill="${NAVY}"/><g fill="${WHITE}"><rect x="27.5" y="25" width="16" height="50" rx="8"/><rect x="56.5" y="25" width="16" height="50" rx="8"/></g></svg>\n`)
  const side = await render({ width: 164, height: 314, plate: NAVY, bars: WHITE, scale: 0.8 })
  writeFileSync(join(root, 'build/installerSidebar.bmp'), bmp(164, 314, side.rgba))

  // tray: Windows and Linux (png + ico)
  const plate = { inset: 0.02, scale: 1.15 }
  const bare = { scale: 1.7 }
  const flat = {
    tray: { ...plate, plate: NAVY, bars: WHITE },
    trayDark: { ...plate, plate: WHITE, bars: NAVY },
    trayPaused: { ...plate, plate: NAVY, bars: WHITE, hollow: true },
    trayPausedDark: { ...plate, plate: WHITE, bars: NAVY, hollow: true },
    trayMonochrome: { ...bare, bars: BLACK },
    trayMonochromePaused: { ...bare, bars: BLACK, hollow: true },
    trayMonochromeInverted: { ...bare, bars: WHITE },
    trayMonochromeInvertedPaused: { ...bare, bars: WHITE, hollow: true }
  }
  for (const [name, options] of Object.entries(flat)) {
    const small = await png(16, options)
    const large = await png(32, options)
    writeFileSync(join(tray, `${name}.png`), large)
    writeFileSync(join(tray, `${name}.ico`), ico([[16, small], [32, large]]))
  }

  // tray: macOS menu bar (1x + @2x); Template images are tinted by the system
  const mac = {
    trayMac: flat.tray,
    trayMacDark: flat.trayDark,
    trayMacPaused: flat.trayPaused,
    trayMacPausedDark: flat.trayPausedDark,
    trayMacMonochromeTemplate: flat.trayMonochrome,
    trayMacMonochromePausedTemplate: flat.trayMonochromePaused
  }
  for (const [name, options] of Object.entries(mac)) {
    writeFileSync(join(tray, `${name}.png`), await png(16, options))
    writeFileSync(join(tray, `${name}@2x.png`), await png(32, options))
  }
  app.quit()
})
