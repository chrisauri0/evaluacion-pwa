/** Realtime Database de Firebase (proyecto prac9-db-sync). Cambia la URL si usas otro proyecto. */
export const FIREBASE_DB_URL = 'https://prac9-db-sync-default-rtdb.firebaseio.com';

/** Colección de publicaciones. Se leen solo las 12 más recientes para no descargar todo. */
export const POSTS_URL = `${FIREBASE_DB_URL}/posts.json`;
export const POSTS_QUERY_URL = `${POSTS_URL}?orderBy=%22$key%22&limitToLast=12`;
