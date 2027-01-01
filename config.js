// Paste your Firebase Realtime Database URL between the quotes, for example
// 'https://my-party-default-rtdb.europe-west1.firebasedatabase.app'
// While it is empty the app runs in demo mode: changes stay on this device only.
const DATABASE_URL = 'https://sylwester-centrum-default-rtdb.europe-west1.firebasedatabase.app';

// true = the party is finished: the page only shows what was there, and the host sleeps.
// The real lock is in the database rules (database.rules.json). To reopen, change both.
const PARTY_OVER = true;
document.documentElement.classList.toggle('over', PARTY_OVER);
