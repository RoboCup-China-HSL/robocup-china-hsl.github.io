export const metadata = {title: 'RoboCup China HSL',description: '中国人形机器人足球联赛'};
export default function RootLayout({children}: {children: React.ReactNode}) {
  return <html lang="zh-CN"><body>{children}</body></html>
}
