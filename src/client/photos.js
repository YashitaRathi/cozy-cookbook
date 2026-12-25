const upload =
    '<label>Photo (optional)<input type=file accept="image/*" name=file onchange="previewPhoto(this)"><img class="photoPreview" hidden alt="Selected photo"></label>',
  nut = ['kcal', 'protein', 'carbs', 'fat']
function previewPhoto(input) {
  const preview = input.nextElementSibling,
    file = input.files[0]
  preview.hidden = true
  preview.removeAttribute('src')
  if (!file) return
  const url = URL.createObjectURL(file)
  preview.onload = () => {
    URL.revokeObjectURL(url)
    preview.hidden = false
  }
  preview.onerror = () => {
    URL.revokeObjectURL(url)
    preview.hidden = true
    toast('Cannot preview this photo. Try a JPEG, PNG or WebP image.')
  }
  preview.src = url
}
async function photo(file, prev = '', avatar = false) {
  if (!file?.size) return prev
  const url = URL.createObjectURL(file)
  const img = new Image(),
    canvas = document.createElement('canvas')
  try {
    img.src = url
    try {
      await img.decode()
    } catch {
      throw Error('Cannot open this photo. Try a JPEG, PNG or WebP image.')
    }
    const size = Math.max(img.naturalWidth, img.naturalHeight)
    for (const [limit, quality] of avatar
      ? [
          [240, 0.78],
          [180, 0.65],
        ]
      : [
          [1000, 0.78],
          [1000, 0.62],
          [800, 0.65],
          [600, 0.6],
          [400, 0.6],
        ]) {
      const scale = Math.min(1, limit / size)
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      let data = canvas.toDataURL('image/webp', quality)
      if (!data.startsWith('data:image/webp;')) {
        // Some mobile browsers export PNG when asked for WebP.
        ctx.globalCompositeOperation = 'destination-over'
        ctx.fillStyle = '#fffbf2'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        data = canvas.toDataURL('image/jpeg', quality)
      }
      const encoded = data.split(',')[1]
      if (encoded && encoded.length <= (avatar ? 80000 : 600000))
        return await api('upload', encoded)
    }
    throw Error('Could not compress this photo. Try a smaller one.')
  } finally {
    URL.revokeObjectURL(url)
    canvas.width = canvas.height = 0
  }
}
