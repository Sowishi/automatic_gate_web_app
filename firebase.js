import { initializeApp } from 'firebase/app'
import { getDatabase } from 'firebase/database'

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: 'AIzaSyDstVPxit7Exupqc5D6DVZ4QB1JaD60tzc',
  authDomain: 'gate-b29fc.firebaseapp.com',
  projectId: 'gate-b29fc',
  storageBucket: 'gate-b29fc.firebasestorage.app',
  messagingSenderId: '318916293094',
  appId: '1:318916293094:web:b3a7c73e6393cd8a306627',
}

const app = initializeApp(firebaseConfig)
const database = getDatabase(app)

export { app, database }