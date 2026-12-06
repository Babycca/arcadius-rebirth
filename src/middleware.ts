import withAuth from "next-auth/middleware";

export default withAuth;

export const config = {
  matcher: [
    // Icônes et logo accessibles sans être connecté : le navigateur les télécharge
    // pour l'onglet et pour installer l'application, souvent sans la session.
    "/((?!api|login|_next/static|_next/image|favicon.ico|icon.png|icons|images|manifest.webmanifest).*)",
  ],
};
