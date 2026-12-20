function moderationRow(r) {
  const action = B(
    r.hidden ? 'Restore' : 'Hide',
    "api('hide',null,'" + r.id + "')",
    '',
    r.hidden ? 'mint' : '',
  )
  return '<div class="moderationRow">' + link(r) + action + '</div>'
}
function admin() {
  M.innerHTML +=
    panel(
      '<h3>Members</h3>' +
        '<div class="memberList">' +
        S.users
          .map((x, i) => {
            const info =
              '<span><b>' +
              E(x.name) +
              '</b> · Sign-in name ' +
              E(x.loginName) +
              (x.admin ? ' · Admin' : '') +
              '</span>'
            const actions = x.admin
              ? ''
              : '<div class="memberActions">' +
                B('Reset password', 'resetMember(' + i + ')') +
                B(x.disabled ? 'Enable' : 'Disable', "api('toggle',null,S.users[" + i + '].uid)') +
                '</div>'
            return '<div class="memberRow">' + info + actions + '</div>'
          })
          .join('') +
        '</div>' +
        form(
          F('name', 'Member name for sign-in') +
            F('password', 'Member password (10+ characters)', '', 'password'),
          'Add member',
          "d=>api('invite',d)",
        ),
    ) + panel('<h3>Recipe moderation</h3>' + R.map(moderationRow).join(''))
}
