import type { Metadata } from "next";
import { Nunito } from "next/font/google";


import "./globals.css";
import AuthLayout from "@/app/components/AuthLayout";
import ThemeProvider from "@/app/components/ThemeProvider";


const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  weight: ["300", "400", "600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://spacebook.sarahpoulin.ca"),
  manifest: "/manifest.json",
  title: "Spacebook",
  description:
    "Find and book spaces at NSCC",
  icons: {
    icon: [
      { rel: "icon", url: "favicon-16x16.png", sizes: "16x16" },
      { rel: "icon", url: "favicon-32x32.png", sizes: "32x32" },
      { rel: "icon", url: "favicon-192x192.png", sizes: "192x192" },
      { rel: "icon", url: "favicon-512x512.png", sizes: "512x512" },
    ],
    apple: [{ rel: "apple-touch-icon", url: "/apple-touch-icon.png" }],
  },
  openGraph: {
    title: "Spacebook",
    description:
      "Find and book spaces at NSCC",
    url: "https://spacebook.sarahpoulin.ca",
    siteName: "Spacebook",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Spacebook",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Spacebook",
    description:
      "Find and book spaces at NSCC",
    images: ["/og-image.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                const theme = localStorage.getItem('theme-preference');
                const isDark = theme === 'dark';
                if (isDark) {
                  document.documentElement.setAttribute('data-theme', 'dark');
                }
              })();
            `,
          }}
        />
      </head>
      <body className={`${nunito.variable} antialiased`}>
        <ThemeProvider>
          <AuthLayout>{children}</AuthLayout>
        </ThemeProvider>
      </body>

    </html>
  );
}
