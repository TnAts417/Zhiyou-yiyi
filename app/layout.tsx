import './globals.css'
export const metadata={title:'知有异议 · 最粗糙的 Demo',description:'从一场质询开始，调查证物，重新审视你的问题。'}
export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="zh-CN"><body>{children}</body></html>
}
