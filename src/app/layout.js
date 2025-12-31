import "./globals.css";

export const metadata = {
  title: "Chiffres Publics - Données ouvertes françaises",
  description: "Visualisation des données publiques françaises : accidents routiers, et plus encore.",
  keywords: ["données ouvertes", "open data", "France", "accidents routiers", "BAAC", "ONISR"],
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
