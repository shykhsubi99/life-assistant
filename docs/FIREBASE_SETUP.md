# Firebase setup

The app uses Firebase Authentication (email/password) and Cloud Firestore.
No server and no Admin SDK are required, and the free Spark plan is enough for personal use.

## Firebase Console
1. Create a project at https://console.firebase.google.com (Google Analytics is not needed).
2. Authentication > Get started > Sign-in method > Email/Password > Enable.
3. Firestore Database > Create database > choose a nearby location > production mode.
4. Firestore Database > Rules: paste the contents of `firestore.rules`, then Publish.
5. Project settings > Your apps > Web (`</>`): register the app and keep the config values.
6. Authentication > Settings > Authorized domains: add `life-assistant-umber.vercel.app`.

## Local development
Create `.env.local` in the project root with the variables listed in `.env.example`,
then run `npm install` and `npm run dev`. `.env.local` is ignored by Git.

## Vercel
Project > Settings > Environment Variables: add the four `VITE_FIREBASE_*` variables,
remove `VITE_API_BASE_URL`, then redeploy. Vite reads variables at build time.
