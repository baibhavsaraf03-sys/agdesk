import Link from "next/link";
export default function NotFound() {
  return <main className="band"><div className="in"><h1>Nothing here</h1><p style={{ margin: "14px 0 20px" }}>That page doesn&apos;t exist, or isn&apos;t out yet.</p><Link className="btn" href="/">Go to the stories</Link></div></main>;
}
