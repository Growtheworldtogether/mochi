/** Shown the moment you tap a tab, while the page loads. */
export default function Skeleton({ hero = false }) {
  return (
    <div className="app">
      <main className="page" aria-busy="true" aria-label="Loading">
        <div className="sk sk-title" />
        {hero ? <div className="sk sk-hero" /> : null}
        <div className="sk sk-card" />
        <div className="sk sk-card short" />
        <div className="sk sk-card" />
      </main>
    </div>
  );
}
