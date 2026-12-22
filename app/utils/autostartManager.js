import log from 'electron-log/main.js'
import AutoLaunch from 'auto-launch'

class AutostartManager {
  constructor ({ app }) {
    this.app = app

    if (process.platform === 'linux') {
      this.nativeAutoLauncher = new AutoLaunch({ name: 'mena-breaks' })
    }
  }

  async setAutostartEnabled (value) {
    log.info(`Stretchly: setting autostart to ${value} on ${process.platform}`)

    if (process.platform === 'linux') {
      await (value ? this.nativeAutoLauncher.enable() : this.nativeAutoLauncher.disable())
    } else {
      this.app.setLoginItemSettings({ openAtLogin: value })
    }
  }

  async autoLaunchStatus () {
    if (process.platform === 'linux') {
      return await this.nativeAutoLauncher.isEnabled()
    } else {
      return this.app.getLoginItemSettings().openAtLogin
    }
  }

  disconnect () {
  }
}

export default AutostartManager
