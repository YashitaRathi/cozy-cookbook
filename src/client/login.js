function welcome({ setup = false, needsKey = false, error } = {}, message = '') {
  if (D.open) D.close()
  $('header').innerHTML = ''
  S = P = R = null
  page = week = 0
  q = collection = ''
  filter = {}
  window.planned = []
  M.innerHTML = `<section class="welcome" aria-labelledby="greeting">
  ${I('cottage')}
  <div class="entry">
   <div class="brand">${I('kitten')}Cozy Cookbook</div>
   <h1 id="greeting">${error ? 'Connection lost' : setup ? 'Start your cookbook' : 'Welcome back'}</h1>
   <p>${E(error || (setup ? 'Create the first admin account for this cookbook.' : 'Sign in to Cozy Cookbook.'))}</p>
   ${
     error
       ? B('Try again', 'startLogin()', '', 'primary')
       : `
   <form id="entryForm">
    ${needsKey ? '<label>Coolify setup key<input name="setupKey" type="password" autocomplete="off" required></label>' : ''}
    <label for="loginName">Name</label>
    <input id="loginName" type="text" name="name" autocomplete="username" required autocapitalize="words" spellcheck="false" placeholder="Enter your name">
    <label for="pass">Password</label>
    <div class="secret">
     <input id="pass" name="password" type="password" maxlength="256" required
      autocomplete="${setup ? 'new-password' : 'current-password'}"
      ${setup ? 'minlength="10" placeholder="At least 10 characters"' : 'placeholder="Enter your password"'}>
     <button type="button" class="plain" aria-label="Show password" onclick="togglePassword(this)">${I('eye')}</button>
    </div>
    <div class="entryOptions">
     <label><input name="remember" type="checkbox"> Keep me signed in</label>
     ${setup ? '' : B('Forgot password?', 'loginHelp()', '', 'plain help')}
    </div>
    <div role="alert" id="entryError">${E(message)}</div>
    <button class="primary">${setup ? 'Create admin account' : 'Sign in'}</button>
   </form>`
   }
   <div class="flourish">${I('flowers')}</div>
   ${!setup && !error ? '<small>New here? Ask your cookbook admin for access.</small>' : ''}
  </div></section>`
  if (error) return
  $('#entryForm').onsubmit = async (e) => {
    e.preventDefault()
    const form = e.currentTarget,
      button = form.querySelector('.primary')
    const data = Object.fromEntries(new FormData(form))
    if (!data.name.trim()) {
      $('#entryError').textContent = 'Please enter your name.'
      $('#loginName').focus()
      return
    }
    data.remember = !!data.remember
    button.disabled = true
    $('#entryError').textContent = ''
    try {
      const result = await request(setup ? 'setup' : 'login', data)
      if (result.error) {
        $('#entryError').textContent = result.error
        $('#pass').select()
        return
      }
      await api('open')
      scrollTo(0, 0)
    } catch {
      startLogin()
    } finally {
      button.disabled = false
    }
  }
}
function togglePassword(button) {
  const field = $('#pass'),
    show = field.type === 'password'
  field.type = show ? 'text' : 'password'
  button.setAttribute('aria-label', show ? 'Hide password' : 'Show password')
  button.innerHTML = I(show ? 'eye-off' : 'eye')
}
function resetMember(i) {
  pop(
    '<h2>Reset password</h2><p>' +
      E(S.users[i].loginName) +
      '</p>' +
      form(
        F('password', 'New member password (10+ characters)', '', 'password'),
        'Reset and sign out member',
        "async d=>{await api('reset',d,S.users[" +
          i +
          "].uid);D.close();toast('Password updated')}",
      ),
  )
}
function loginHelp() {
  pop(
    '<h2>Password help</h2><p>Use the name you registered or the one your admin gave you. Capitalization doesn’t matter. Your admin can check your sign-in name in Members.</p><p>Check your saved passwords in your browser or password manager. For a member account, ask the cookbook admin to reset your password.</p><p>Keep your admin password in a password manager. There is no automatic recovery.</p>',
  )
}
async function signOut() {
  const result = await request('logout')
  if (result.error) return toast(result.error)
  location.replace('/login')
}
async function startLogin() {
  const account = await request('identify')
  if (!account.signedIn) return welcome(account)
  try {
    await api('open')
  } catch {
    welcome({ error: 'Could not open your cookbook. Please try again.' })
  }
}
