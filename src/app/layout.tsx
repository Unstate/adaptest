import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "АдапТест",
  description: "Система адаптивного тестирования",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
