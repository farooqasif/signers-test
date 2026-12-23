import { PageController, sendEntry } from './page-controller.js';

function element<T extends HTMLElement>(id: string, type: new () => T): T {
  const found = document.getElementById(id);
  if (!(found instanceof type)) throw new Error(`The page has no ${id}`);
  return found;
}

const form = element('submission', HTMLFormElement);
const field = element('entry', HTMLInputElement);
const message = element('message', HTMLParagraphElement);

const controller = new PageController(
  {
    readEntry: () => field.value,
    clearEntry: () => {
      field.value = '';
    },
    setLocked: (locked) => {
      // Read-only, not disabled: a disabled field loses the focus.
      field.readOnly = locked;
    },
    showMessage: (text) => {
      message.textContent = text;
    },
  },
  (entry) => sendEntry((...request) => fetch(...request), entry),
);

// The Enter button and the keyboard Enter key both arrive here.
form.addEventListener('submit', (event) => {
  event.preventDefault();
  controller.submit();
});
