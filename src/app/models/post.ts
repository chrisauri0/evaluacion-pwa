export interface Post {
  /** Identificador único: fecha ISO de creación (compatible con las publicaciones anteriores). */
  id: string;
  title: string;
  location: string;
  /** URL o data URL (JPEG) de la foto. Vacío si no tiene. */
  image: string;
  createdAt: string;
  /** Solo en pantalla: la publicación está en la cola local y aún no llega al servidor. */
  pending?: boolean;
}

export interface NewPostInput {
  title: string;
  location: string;
  image: string;
}
