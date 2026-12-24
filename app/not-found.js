import Link from 'next/link';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
    return (
        <main className="bg-[#0A0A0A] min-h-screen text-white flex flex-col items-center justify-center text-center gap-6 px-6">
            <h1 className="text-5xl md:text-7xl font-bold font-condensed">Off track</h1>
            <p className="text-gray-400">That page does not exist.</p>
            <Link href="/" className="bg-[#B90E0A] hover:bg-[#FF1801] px-8 py-3 rounded-sm text-sm font-bold uppercase tracking-wider font-condensed">Back to the pits</Link>
        </main>
    );
}
