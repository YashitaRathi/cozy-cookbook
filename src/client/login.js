function welcome({ mode = 'login', legacy = false, error } = {}, message = '') {
  const signup = mode === 'register',
    linking = mode === 'linkEmail'
  const title = signup ? 'Create your account' : linking ? 'Link your email' : 'Welcome back'
  const intro = signup
    ? 'All signed-in cooks can see your display name and published recipes.'
    : linking
      ? 'Use your previous sign-in name and password to keep your cookbook.'
      : 'Sign in to Cozy Cookbook.'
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
   <h1 id="greeting">${error ? 'Connection lost' : title}</h1>
   <p>${E(error || intro)}</p>
   ${
     error
       ? B('Try again', 'startLogin()', '', 'primary')
       : `
   <form id="entryForm">
    ${
      signup || linking
        ? `<label for="displayName">${signup ? 'Display name' : 'Previous sign-in name'}</label>
    <input id="displayName" name="name" type="text" autocomplete="${signup ? 'nickname' : 'username'}" ${signup ? 'maxlength="80"' : ''} required placeholder="Enter your name">`
        : ''
    }
    <label for="loginEmail">Email address</label>
    <input id="loginEmail" type="email" name="email" autocomplete="${mode === 'login' ? 'username' : 'email'}" maxlength="254" required autocapitalize="none" spellcheck="false" placeholder="you@example.com">
    <label for="pass">Password</label>
    <div class="secret">
     <input id="pass" name="password" type="password" maxlength="256" required
      autocomplete="${signup ? 'new-password' : 'current-password'}"
      ${signup ? 'minlength="10" placeholder="At least 10 characters"' : 'placeholder="Enter your password"'}>
     <button type="button" class="plain" aria-label="Show password" onclick="togglePassword(this)">${I('eye')}</button>
    </div>
    <div class="entryOptions">
     <label><input name="remember" type="checkbox"> Keep me signed in</label>
     ${signup ? '' : B('Password help', 'loginHelp()', '', 'plain help')}
    </div>
    <div role="alert" id="entryError">${E(message)}</div>
    <button class="primary">${signup ? 'Create account' : linking ? 'Link email and sign in' : 'Sign in'}</button>
   </form>`
   }
   <div class="flourish">${I('flowers')}</div>
   ${
     error
       ? ''
       : `<div class="accountLinks">
     ${mode === 'login' ? B('Create account', "welcome({mode:'register',legacy:" + legacy + '})', '', 'mint') : B('Back to sign in', 'welcome({legacy:' + legacy + '})', '', 'plain')}
     ${legacy && mode === 'login' ? B('Already have a username? Link your email', "welcome({mode:'linkEmail',legacy:true})", '', 'plain') : ''}
   </div>`
   }
  </div></section>`
  if (error) return
  $('#entryForm').onsubmit = async (e) => {
    e.preventDefault()
    const form = e.currentTarget,
      button = form.querySelector('.primary')
    const data = Object.fromEntries(new FormData(form))
    if ((signup || linking) && !data.name.trim()) {
      $('#entryError').textContent = 'Please enter your name.'
      $('#displayName').focus()
      return
    }
    data.remember = !!data.remember
    button.disabled = true
    $('#entryError').textContent = ''
    try {
      const result = await request(mode, data)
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
function loginHelp() {
  pop(
    '<h2>Password help</h2><p>Check your browser or password manager for your saved password. Email recovery is unavailable.</p>',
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
