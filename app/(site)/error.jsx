"use client";
export default function SiteError({ reset }) {
  return (
    <main className="band"><div className="in">
      <h1>That page didn&apos;t load</h1>
      <p style={{ margin: "14px 0 20px" }}>The World Bank&apos;s figures may be slow to answer. Try once more, or go back to the stories.</p>
      <button type="button" onClick={() => reset()}>Try again</button> <a className="btn y" href="/">Stories</a>
    </div></main>
  );
}
