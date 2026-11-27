import { Spinner } from './components/DataStates';

export default function Loading() {
    return (
        <main className="bg-[#0A0A0A] min-h-screen pt-40">
            <Spinner label="Loading page" />
        </main>
    );
}
