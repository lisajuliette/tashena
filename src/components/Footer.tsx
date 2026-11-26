import MoonPhase from '@/components/MoonPhase';
import { company } from '@/lib/company';

export default function Footer() {
  return (
    <footer className="foot">
      <p className="legal">
        <span>{company.legalName}</span>
        <span className="sep" aria-hidden="true">
          ·
        </span>
        <span>{company.kvk}</span>
        <span className="sep" aria-hidden="true">
          ·
        </span>
        <a className="mail" href={`mailto:${company.email}`}>
          {company.email}
        </a>
      </p>
      <MoonPhase />
    </footer>
  );
}
