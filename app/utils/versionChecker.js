class VersionChecker {
  latest () {
    return fetch(
      'https://api.github.com/repos/ma7moudfathy/mena-breaks/releases/latest',
      {
        method: 'GET',
        headers: { 'User-Agent': 'ma7moudfathy/mena-breaks' },
        mode: 'cors',
        cache: 'default'
      })
      .then(response => response.text())
      .then(body => JSON.parse(body).tag_name)
      .catch(() => {})
  }
}

export default VersionChecker
