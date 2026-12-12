import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:'ResumeLens — Evidence-first résumé review',description:'Know what to cut, add and keep. Private, rules-based résumé review.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
