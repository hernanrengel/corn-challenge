import CornBuyer from './components/CornBuyer';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <h1 className="text-3xl font-bold mb-6">Bob Corn</h1>
      <CornBuyer clientId="demo-client" />
    </main>
  );
}
