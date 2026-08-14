import "./globals.css";

export const metadata = {
  title: "CityU MSAIB 选课板｜2026/27 Semester A + B",
  description: "从 CityU Master Class Schedule 整理的 MSAIB 课程、Section、考核与公开经验信息。",
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
