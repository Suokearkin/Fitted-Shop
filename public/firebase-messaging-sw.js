// Background push handler for Firebase Cloud Messaging.
// Service workers can't read process.env, so this config is hardcoded.
// These are public client identifiers (not secrets) — safe to ship in a static asset.
importScripts('https://www.gstatic.com/firebasejs/12.15.0/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/12.15.0/firebase-messaging-compat.js')

firebase.initializeApp({
  apiKey: 'AIzaSyC9Wje0nhuafOrIPyrR_5AmTTcNzE4O5VU',
  authDomain: 'fitted-71b3d.firebaseapp.com',
  projectId: 'fitted-71b3d',
  messagingSenderId: '445007333613',
  appId: '1:445007333613:web:d5873130cfb49c20bde4e4',
})

const messaging = firebase.messaging()

messaging.onBackgroundMessage((payload) => {
  const { title, body, icon } = payload.notification || {}
  self.registration.showNotification(title || 'FITTED', {
    body,
    icon: icon || '/logo.png',
  })
})
