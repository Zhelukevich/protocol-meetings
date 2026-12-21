import "@fontsource-variable/golos-text";
import "./globals.css";

export const metadata = {
  title: "Протокол — итоги встречи",
  description: "Из расшифровки встречи в краткое резюме и задачи.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
