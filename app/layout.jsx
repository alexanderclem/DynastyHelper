import "./globals.css";

export const metadata = {
  title: "Dynasty War Room",
  description: "CFB recruiting and roster manager",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
