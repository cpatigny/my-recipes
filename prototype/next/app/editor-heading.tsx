import Link from 'next/link';

export function EditorHeading({ title, back }: { title: string; back: string }) {
  return (
    <div className="editor-heading">
      <Link href={back} className="recipe-back" aria-label="Retour">
        <span className="material-icons-round" aria-hidden="true">arrow_back</span>
      </Link>
      <h1>{title}</h1>
    </div>
  );
}
