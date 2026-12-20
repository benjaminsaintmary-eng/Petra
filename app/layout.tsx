import './globals.css';
export const metadata = {title:'Petra Baby Care',description:'متابعة رعاية الأطفال بالعربية',manifest:'/manifest.webmanifest'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ar" dir="rtl"><body>{children}</body></html>}
