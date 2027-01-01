import Link from 'next/link';

export default function NotFound() {
  return (
    <>
      <h1>Page introuvable</h1>
      <Link href="/" className="back-link">
        <span aria-hidden="true">←</span> Toutes les recettes
      </Link>
    </>
  );
}
