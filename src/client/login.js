function welcome({ mode = 'login', legacy = false, error } = {}, message = '') {
  if (location.pathname !== '/login') {
    history.replaceState({ destination: location.pathname }, '', '/login')
  }
  const forgot = mode === 'forgot'
  const signup = mode === 'register',
    linking = mode === 'linkEmail'
  const title = forgot
    ? 'Reset password'
    : signup
      ? 'Create your account'
      : linking
        ? 'Link your email'
        : 'Welcome back'
  const intro = forgot
    ? 'Enter your verified email to request a reset code.'
    : signup
      ? 'All signed-in cooks can see your display name and shared recipes.'
      : linking
        ? 'Use your previous sign-in name and password to keep your cookbook.'
        : 'Sign in to Cozy Cookbook.'
  document.title = (mode === 'login' ? 'Sign in' : title) + ' · Cozy Cookbook'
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
    <div id="codeFields" hidden>
      <label for="mailCode">Email code</label>
      <input id="mailCode" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" placeholder="6-digit code">
    </div>
    <div id="passwordFields" ${forgot ? 'hidden' : ''}>
    <label for="pass">${forgot ? 'New password' : 'Password'}</label>
    <div class="secret">
     <input id="pass" name="password" type="password" maxlength="256" ${forgot ? 'disabled' : 'required'}
      autocomplete="${signup || forgot ? 'new-password' : 'current-password'}"
      ${signup || forgot ? 'minlength="10" placeholder="At least 10 characters"' : 'placeholder="Enter your password"'}>
     <button type="button" class="plain" aria-label="Show password" onclick="togglePassword(this)">${I('eye')}</button>
    </div>
    </div>
    ${
      forgot
        ? ''
        : `<div class="entryOptions">
     <label><input name="remember" type="checkbox"> Keep me signed in</label>
     ${mode === 'login' ? B('Forgot password?', 'welcome({mode:"forgot",legacy:' + legacy + '})', '', 'plain help') : ''}
    </div>`
    }
    <p role="status" id="mailStatus"></p>
    <div role="alert" id="entryError">${E(message)}</div>
    <button class="primary">${forgot ? 'Send reset code' : signup ? 'Create account' : linking ? 'Link email and sign in' : 'Sign in'}</button>
    <button type="button" class="plain" id="resend" hidden>Resend code</button>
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
   ${
     !error && mode === 'login'
       ? `
    <section class="demoEntry" aria-labelledby="demoTitle">
      <h2 id="demoTitle">Just looking around?</h2>
      <p>Try a sample cookbook with recipes, a weekly menu, and your own pantry.</p>
      <button type="button" class="demoButton" onclick="startDemo(this)">${I('book-open')} Explore the demo</button>
      <small>No account needed · Changes are temporary</small>
      <p id="demoStatus" role="alert"></p>
    </section>`
       : ''
   }
  </div></section>`
  if (error) return
  const resend = $('#resend'),
    code = $('#mailCode')
  resend.onclick = () => submit(true)
  $('#entryForm').onsubmit = (e) => {
    e.preventDefault()
    submit(false)
  }
  async function submit(again) {
    const form = $('#entryForm'),
      button = form.querySelector('.primary')
    const data = Object.fromEntries(new FormData(form))
    if ((signup || linking) && !data.name.trim()) {
      $('#entryError').textContent = 'Please enter your name.'
      $('#displayName').focus()
      return
    }
    data.remember = !!data.remember
    const checking = code.required && !again
    if (checking) data.code = code.value.trim()
    if (forgot && !checking) delete data.password
    resend.disabled = button.disabled = true
    const demoButton = $('.demoButton')
    if (demoButton) demoButton.disabled = true
    $('#entryError').textContent = ''
    try {
      const result = await request(forgot && checking ? 'recover' : mode, data)
      if (!form.isConnected) return
      if (result.changed)
        return welcome(
          { legacy, mode: 'login' },
          'Password updated. Sign in with your new password.',
        )
      if (result.pending) {
        $('#codeFields').hidden = resend.hidden = false
        code.required = true
        code.value = ''
        $('#loginEmail').readOnly = true
        if (signup || linking) $('#displayName').readOnly = true
        if (forgot) {
          $('#passwordFields').hidden = $('#pass').disabled = false
          $('#pass').required = true
        }
        $('#mailStatus').textContent =
          (forgot
            ? 'If the email is verified, we’ll send a reset code.'
            : 'Check your inbox for a verification code.') +
          ' Codes expire in 10 minutes. Wait a minute before resending.'
        button.textContent = forgot ? 'Reset password' : 'Verify and sign in'
        code.focus()
        return
      }
      if (result.error) {
        $('#entryError').textContent = result.error
        if (checking) code.select()
        return
      }
      page = sectionId(history.state?.destination)
      await api('open')
      scrollTo(0, 0)
      if (signup && S) openGuide()
    } catch {
      startLogin()
    } finally {
      resend.disabled = button.disabled = false
      if (demoButton) demoButton.disabled = false
    }
  }
}
async function startDemo(button) {
  const status = $('#demoStatus')
  const controls = Array.from(M.querySelectorAll('button,input'))
  const disabled = controls.map((control) => control.disabled)
  controls.forEach((control) => (control.disabled = true))
  button.textContent = 'Opening the cookbook…'
  status.textContent = ''
  try {
    const result = await request('demo')
    if (!result.signedIn) {
      status.textContent = result.error || 'Could not open the demo. Please try again.'
      return
    }
    await clearOffline()
    page = 0
    await api('open')
    scrollTo(0, 0)
  } catch {
    status.textContent = 'Could not open the demo. Please try again.'
  } finally {
    controls.forEach((control, i) => (control.disabled = disabled[i]))
    button.innerHTML = I('book-open') + ' Explore the demo'
  }
}
function togglePassword(button) {
  const field = $('#pass'),
    show = field.type === 'password'
  field.type = show ? 'text' : 'password'
  button.setAttribute('aria-label', show ? 'Hide password' : 'Show password')
  button.innerHTML = I(show ? 'eye-off' : 'eye')
}
async function signOut() {
  const result = await request('logout')
  if (result.error) return toast(result.error)
  await clearOffline()
  location.replace('/login')
}
async function startLogin() {
  const account = await request('identify')
  if (account.error) return openOffline()
  if (!account.signedIn) {
    await clearOffline()
    return welcome(account)
  }
  try {
    page = sectionId(history.state?.destination || location.pathname)
    await api('open')
    syncOffline()
  } catch {
    welcome({ error: 'Could not open your cookbook. Please try again.' })
  }
}
