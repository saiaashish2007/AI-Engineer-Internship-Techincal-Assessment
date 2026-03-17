import "./globals.css";

export const metadata = {
  title: "AI Engineer Intern Weather Assessment",
  description: "Next.js frontend for weather technical assessment"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
