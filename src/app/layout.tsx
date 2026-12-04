import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DISPARO DE CAMPANHAS — Enter.com | SCM TECH",
  description:
    "Sistema de Disparo de Campanhas WhatsApp (SKY, FIBRA e Nova Parabólica) — Enter.com Telecomunicações. Desenvolvido por SCM TECH.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen flex flex-col bg-slate-950 text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
