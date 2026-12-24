const $ = (selector) => document.querySelector(selector)
// Only the explicit comparison URL replays the original failure.
const baseline = new URLSearchParams(location.search).get('baseline') === '1'
if (baseline) {
  document.body.dataset.baseline = 'true'
  $('#before').hidden = false
  $('#compare').hidden = true
}

const modal = $('dialog'),
  frequency = $('#cadence'),
  highlights = $('#details'),
  open = $('#open')
let committed = { frequency: 'weekly', highlights: true }
open.onclick = () => {
  frequency.value = committed.frequency
  highlights.checked = committed.highlights
  $('#status').textContent = ''
  modal.showModal()
  frequency.focus()
}
$('#cancel').onclick = () => modal.close('cancel')
$('form').onsubmit = (event) => {
  event.preventDefault()
  committed = { frequency: frequency.value, highlights: highlights.checked }
  const text = {
    weekly: 'Weekly · Monday morning',
    daily: 'Daily · Every morning',
    never: 'Off · No scheduled emails',
  }
  $('#summary').textContent =
    text[frequency.value] +
    (frequency.value !== 'never' && !highlights.checked ? ' · Summary only' : '')
  modal.close('save')
}
modal.addEventListener('cancel', () => {
  modal.returnValue = 'cancel'
})
modal.addEventListener('close', () => {
  const saved = modal.returnValue === 'save'
  const target = baseline ? $('#source') : open
  target.focus({ preventScroll: true })
  $('#status').textContent =
    (saved ? 'Preferences updated.' : 'Changes discarded.') +
    (baseline ? ' Focus moved to the header.' : ' Focus returned to Edit digest.')
})
modal.onkeydown = (e) => {
  if (e.key !== 'Tab') return
  const end = $('#apply')
  if (e.shiftKey && document.activeElement === frequency) {
    e.preventDefault()
    end.focus()
  } else if (!e.shiftKey && document.activeElement === end) {
    e.preventDefault()
    frequency.focus()
  }
}
