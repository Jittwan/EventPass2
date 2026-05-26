import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { EVENT_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: {
    default: `${EVENT_NAME} — Registration`,
    template: `%s — ${EVENT_NAME}`,
  },
  description: `Register for ${EVENT_NAME}, upload your documents, and manage your submission.`,
};

const FONT_STACK =
  'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans Thai", sans-serif';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        style={{ fontFamily: FONT_STACK }}
        className="min-h-screen antialiased"
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
