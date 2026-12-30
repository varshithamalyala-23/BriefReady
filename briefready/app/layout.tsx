import './globals.css';
export const metadata = { title: 'BriefReady', description: 'Turn a client message into a checkable project brief.' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
