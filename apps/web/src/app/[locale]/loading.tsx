export default function LocaleLoading() {
  return (
    <main className="container content-loading" aria-busy="true">
      <span className="content-loading-mark" aria-hidden="true" />
      <span className="sr-only">Loading content</span>
    </main>
  );
}
