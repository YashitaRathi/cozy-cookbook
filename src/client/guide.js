const guideSteps = [
  {
    icon: 'cookbook',
    title: 'Welcome to Cozy Cookbook',
    steps: [
      'Open <b>Our Cookbook</b> to browse recipes shared by members. Search for a dish or try a cuisine in <b>Filters</b>.',
      'Tap the heart on a recipe to keep it in <b>My Recipe Shelf → Favorites</b>.',
    ],
  },
  {
    icon: 'pencil',
    title: 'Write your first recipe',
    steps: [
      'Tap <b>Write a recipe</b>. Give it a name and choose a cuisine if you like.',
      'Under <b>Visibility</b>, choose <b>Only me</b> for a private recipe. The default shares it with all members.',
      'Add each ingredient and step in its own box, then tap <b>Save recipe</b>. To finish later, tap <b>Save draft</b> and return to <b>My Recipe Shelf → Drafts</b> in this browser.',
    ],
  },
  {
    icon: 'leaf',
    title: 'Use what you have',
    steps: [
      'Go to <b>Basket → My pantry</b>. Choose a category, enter ingredients like carrots, onions and peas, then tap <b>Add to pantry</b>.',
      'In <b>Our Cookbook</b>, tap <b>What can I cook?</b> and then <b>Find recipes</b> to see how many ingredients you’re missing.',
    ],
  },
  {
    icon: 'calendar-days',
    title: 'Plan meals and shop',
    steps: [
      'In <b>Weekly Menu</b>, tap <b>Add meal</b> beside a date. Pick a recipe and tap <b>Add to plan</b>.',
      'Tap <b>Shop this week</b> to add missing ingredients to your basket. Optional ingredients stay off the list.',
      'Check off purchases in <b>Basket</b> to add them to your pantry.',
    ],
  },
  {
    icon: 'chef-hat',
    title: 'Cook one step at a time',
    steps: [
      'Open a recipe and tap <b>Cooking mode</b>. Under <b>Ingredients</b>, use + or − to adjust servings and check off items as you go.',
      'Enter minutes and tap <b>Start timer</b>. Keep cooking mode open for alerts.',
      'Need a break? Tap <b>Exit</b>. Reopen the recipe on this device to resume your step.',
    ],
  },
  {
    icon: 'bookmark',
    title: 'Keep a copy handy',
    steps: [
      demoMode
        ? 'Use <b>Reset</b> to start again with fresh samples. Changes stay in this demo tab.'
        : 'Tap <b>Save offline</b> on a trusted device. Anyone using this browser offline can read the copy. Find it in <b>My Recipe Shelf → Offline recipes</b>.',
      'For a paper copy or PDF, open the recipe and tap <b>Print</b>.',
      'To revisit this guide, tap your profile picture or initial and choose <b>Getting started</b>.',
    ],
  },
]

function openGuide() {
  // Keep any unfinished profile edits in the dialog beneath the guide.
  const box = document.createElement('dialog')
  box.className = 'welcomeGuide'
  box.setAttribute('aria-labelledby', 'guideTitle')
  box.onclose = () => box.remove()
  document.body.append(box)
  let index = 0
  function showStep() {
    const { icon, title, steps } = guideSteps[index]
    const last = index === guideSteps.length - 1
    box.innerHTML = `
      <div class="guideTop">
        <strong>Step ${index + 1} of ${guideSteps.length}</strong>
        <button type="button" class="plain" data-skip>Skip guide</button>
      </div>
      <div class="guideTrack" aria-hidden="true">${guideSteps.map((_, i) => (i <= index ? '<span class="filled"></span>' : '<span></span>')).join('')}</div>
      <div class="guideArt" aria-hidden="true">${I(icon)}${I('berries')}</div>
      <h2 id="guideTitle" tabindex="-1">${title}</h2>
      <ol>${steps.map((text) => '<li>' + text + '</li>').join('')}</ol>
      <div class="guideButtons">
        ${index ? '<button type="button" data-back>Back</button>' : ''}
        <button type="button" class="primary" data-next>${last ? 'Done' : 'Next' + I('chevron-right')}</button>
      </div>`
    box.querySelector('[data-skip]').onclick = () => box.close()
    if (index)
      box.querySelector('[data-back]').onclick = () => {
        index--
        showStep()
      }
    box.querySelector('[data-next]').onclick = () => {
      if (last) return box.close()
      index++
      showStep()
    }
    if (!box.open) box.showModal()
    box.querySelector('h2').focus({ preventScroll: true })
    box.scrollTop = 0
  }
  showStep()
}
