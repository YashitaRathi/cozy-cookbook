function portrait(person) {
  const initial = E(person.name[0].toUpperCase())
  return person.avatar
    ? `<img loading="lazy" alt="" src="${E(person.avatar)}" data-initial="${initial}" onerror="this.replaceWith(this.dataset.initial)">`
    : initial
}
function chefPage() {
  const cards = S.chefs
    .map(
      (c) => `
   <section class="panel chefCard">
     <div class="chefIdentity"><div class="chefPortrait">${portrait(c)}</div>
       <div><h2>${E(c.name)}</h2><strong>★ ${c.average.toFixed(2)}</strong> · ${c.reviews} review${c.reviews === 1 ? '' : 's'} · ${c.count} recipes</div>
     </div>
     ${c.bio ? '<p>' + E(c.bio) + '</p>' : ''}
     <h3>Popular recipes</h3>
     ${c.top.map((t) => `<button class="plain chefDish" onclick="detail('${t.id}')">${I('book-open')}<span>${E(V(find(t.id)).title)}</span><strong>★ ${t.average.toFixed(1)}</strong></button>`).join('')}
   </section>`,
    )
    .join('')
  M.innerHTML = `<div class="chefPage">
   ${B('Our Cookbook', 'go(0)', 'chevron-left', 'plain')}
   <h1>Popular Chefs${I('flowers')}</h1>
   <p>Meet the cooks with at least 6 published recipes and an average rating above 4 stars.</p>
   ${cards ? '<div class="chefGrid">' + cards + '</div>' : '<div class="panel basketEmpty">' + I('meadow') + '<h2>No chefs here yet</h2><p>Share recipes and leave reviews to help this page grow.</p></div>'}
 </div>`
}
function profile() {
  pop(
    `<h2>My profile</h2>${demoMode ? '<p>Sample profile · Changes last for this demo only.</p>' : `<p>Email <strong>${E(S.email || 'Sign out to link your email')}</strong></p>`}
 ${B('Getting started', 'openGuide()', 'book-open', 'mint guideLink')}
 <strong>Appearance</strong>${themePicker()}
 <form class="profileForm" onsubmit="event.preventDefault();saveProfile(this)">
   <div class="chefIdentity">
     <div class="chefPortrait">${portrait(S)}</div>
     <div><input hidden type=file accept="image/*" aria-label="Profile picture" onchange="profilePreview(this)">
     ${B('Change picture', 'this.previousElementSibling.click()', 'upload')}
     <button type="button" class="plain" data-clear ${S.avatar ? '' : 'hidden'} onclick="clearPortrait(this.form)">Remove picture</button></div>
   </div>
   ${F('name', 'Display name', S.name)}
   <label>Short biography (optional)<textarea rows="3" name="bio" maxlength="240" placeholder="What do you love to cook?">${E(S.bio)}</textarea></label>
   <small>Up to 240 characters. Your picture and bio appear in Popular Chefs when you qualify.</small>
   <button class="primary">Save profile</button>
 </form>` +
      row(
        B('Nutrition', 'go(4)', 'chart-pie') +
          B('My Recipes', 'go(3,MY_RECIPES)', 'book-open') +
          (demoMode ? B('Exit demo', 'exitDemo()') : B('Sign out', 'signOut()')),
      ),
  )
}
function clearPortrait(f) {
  f.querySelector('input[type=file]').value = ''
  f.dataset.clear = 'yes'
  f.querySelector('.chefPortrait').textContent = S.name[0].toUpperCase()
  f.querySelector('[data-clear]').hidden = true
}
function profilePreview(input) {
  const file = input.files[0],
    f = input.form
  if (!file) return
  const img = new Image(),
    url = URL.createObjectURL(file)
  const initial = S.name[0].toUpperCase()
  img.alt = ''
  img.onload = () => URL.revokeObjectURL(url)
  img.onerror = () => {
    URL.revokeObjectURL(url)
    img.replaceWith(initial)
  }
  img.src = url
  f.querySelector('.chefPortrait').replaceChildren(img)
  f.querySelector('[data-clear]').hidden = false
  f.dataset.clear = ''
}
async function saveProfile(f) {
  const button = f.querySelector('.primary')
  button.disabled = true
  try {
    const avatar = await photo(
      f.querySelector('input[type=file]').files[0],
      f.dataset.clear ? '' : S.avatar,
      true,
    )
    await api('profile', {
      name: f.elements.namedItem('name').value,
      bio: f.elements.bio.value,
      avatar,
    })
    if (f.isConnected) D.close()
    toast('Profile saved')
  } catch (err) {
    button.disabled = false
    toast(err.message)
  }
}
