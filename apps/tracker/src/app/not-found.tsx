import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card state-card">
      <h1>Страница не найдена</h1>
      <p className="note">Такого раздела в трекере нет.</p>
      <Link href="/" className="primary">
        На обзор
      </Link>
    </div>
  );
}
