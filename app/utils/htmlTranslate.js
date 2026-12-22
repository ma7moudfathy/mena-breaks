class HtmlTranslate {
  constructor (document) {
    this.document = document
  }

  async translate () {
    await Promise.all([...this.document.querySelectorAll('[data-i18next]')].map(async element => {
      if (element.dataset.i18nextOptions) {
        element.innerHTML = await window.i18next.t(element.dataset.i18next, JSON.parse(element.dataset.i18nextOptions))
      } else {
        element.innerHTML = await window.i18next.t(element.dataset.i18next)
      }
    }))
    this.document.body.dir = await window.i18next.dir()
  }
}

export default HtmlTranslate
