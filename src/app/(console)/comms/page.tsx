import Link from "next/link";
import { getWorld } from "@/lib/world";
import { MessageList } from "@/components/Messages";

export const metadata = { title: "Notices & Messages" };

export default async function Comms({ searchParams }: { searchParams: Promise<{ board?: string }> }) {
  const w = await getWorld();
  const { board } = await searchParams;
  const all = w.messages();
  const boards = [...new Set(all.map((m) => m.board ?? "General"))].sort();
  const list = (board ? all.filter((m) => (m.board ?? "General") === board) : all)
    .sort((a, b) => Number(!!b.pin) - Number(!!a.pin));
  return (
    <>
      <h1>Notices &amp; Messages</h1>
      {!w.profile && <p className="dim">Recovery mode: public boards only.</p>}
      <div className="tabs">
        <Link href="/comms" className={!board ? "on" : ""}>All ({all.length})</Link>
        {boards.map((b) => <Link key={b} href={`/comms?board=${encodeURIComponent(b)}`} className={board === b ? "on" : ""}>{b} ({all.filter((m) => (m.board ?? "General") === b).length})</Link>)}
      </div>
      <section className="panel"><MessageList w={w} list={list} ack /></section>
    </>
  );
}
