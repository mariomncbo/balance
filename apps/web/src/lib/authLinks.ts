// Dirección a la que vuelve el enlace del correo (debe estar en Supabase → Authentication → URL Configuration →
// Redirect URLs). En iOS es `balance://confirmar`; en la web, la propia app.
export const confirmUrl = (): string => `${location.origin}${import.meta.env.BASE_URL}confirmar`;
export const recoveryUrl = (): string => `${location.origin}${import.meta.env.BASE_URL}nueva-contrasena`;
