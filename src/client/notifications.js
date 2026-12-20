function postBell() {
  const count = S.news.filter((post) => !post.read).length
  return (
    '<button type="button" class="plain postBell" aria-label="Kitchen post, ' +
    count +
    ' unread notifications" onclick="news()">' +
    I('bell') +
    (count ? '<span>' + count + '</span>' : '') +
    '</button>'
  )
}
function postRow(post, index) {
  let { actor, kind, title } = post
  // Older posts have a single message and no timestamp.
  if (post.msg) {
    const parts = post.msg.match(/^(.+?) (added|updated|reviewed|customized) (.+)$/s)
    if (parts) [, actor, kind, title] = parts
    else title = post.msg
  }
  const icon =
    { added: 'cookbook', updated: 'pencil', reviewed: 'heart', customized: 'chef-hat' }[kind] ||
    'bell'
  const action = {
    added: 'shared a recipe',
    updated: 'updated a recipe',
    reviewed: 'left a review',
    customized: 'made their own version',
  }[kind]
  const when = post.at
    ? new Date(post.at).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : ''
  const available = find(post.id)
  const content =
    '<span class="postIcon ' +
    E(kind) +
    '">' +
    I(icon) +
    '</span><span class="postText">' +
    (action ? '<span><b>' + E(actor) + '</b> ' + action + '</span>' : '') +
    '<strong>' +
    E(title) +
    '</strong>' +
    '<small class="postStatus"><span>' +
    (post.read ? 'Read' : 'Unread') +
    '</span>' +
    E(when) +
    '</small>' +
    (available ? '' : '<small>Recipe unavailable</small>') +
    '</span>'
  return (
    '<button type="button" class="postRow ' +
    (post.read ? 'read' : 'unread') +
    '" onclick="openPost(' +
    index +
    ')">' +
    content +
    (available ? I('chevron-right') : '') +
    '</button>'
  )
}
function news() {
  const mark = S.news.some((x) => !x.read)
    ? B('Mark all as read', 'updatePosts("markRead")', '', 'plain markAll')
    : ''
  const list = S.news.length
    ? mark +
      '<div class="postList">' +
      S.news.map(postRow).join('') +
      '</div>' +
      B('Clear all', 'updatePosts("clearPosts")', 'trash-2', 'plain clearPosts')
    : '<div class="emptyPost">' + I('flowers') + '<p>You’re all caught up.</p></div>'
  pop('<h2>Kitchen post</h2>' + list)
}
function openPost(index) {
  const post = S.news[index]
  if (!post.read) return updatePosts('markRead', post)
  if (find(post.id)) detail(post.id)
}
async function updatePosts(action, post) {
  const list = D.querySelector('.postList')
  const buttons = D.querySelectorAll('.postRow,.clearPosts,.markAll')
  buttons.forEach((b) => (b.disabled = true))
  try {
    await api(action, post ? [post.postId] : S.news.map((x) => x.postId))
    if (!S || !list.isConnected || !D.open) return
    if (post && find(post.id)) detail(post.id)
    else news()
  } finally {
    buttons.forEach((b) => (b.disabled = false))
  }
}
