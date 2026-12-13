import { Link } from 'react-router-dom';
import { Clock, Facebook, HeartPulse, Instagram, Linkedin, Mail, MapPin, Phone, Twitter } from 'lucide-react';
import { APP_CONFIG } from '@/constants/config';
import { ROUTES } from '@/constants/routes';
import { landingContainer } from './landingLayout';
import { scrollToSection } from './scrollToSection';

const QUICK_LINKS: Array<{ label: string; target?: string; to?: string; href?: string }> = [
  { label: 'Accueil', target: 'accueil' },
  { label: 'Connexion médecin', to: ROUTES.LOGIN },
  { label: 'Devenir spécialiste partenaire', to: ROUTES.REGISTER },
  { label: 'Espace établissement', href: APP_CONFIG.HOSPITAL_APP_URL },
  { label: 'Contact', target: 'contact' },
];

const SERVICES = ['Médecine générale', 'Cardiologie', 'Orthopédie', 'Pédiatrie', 'Gynécologie'];

const SOCIALS = [
  { label: 'Facebook', icon: Facebook },
  { label: 'X (Twitter)', icon: Twitter },
  { label: 'Instagram', icon: Instagram },
  { label: 'LinkedIn', icon: Linkedin },
];

/** Pied de page marine en 4 colonnes, barre de mentions en bas. */
export function LandingFooter() {
  return (
    <footer id="contact" className="scroll-mt-24 bg-[#071C3F] text-white">
      <div className={`${landingContainer} grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.3fr]`}>
        <div>
          <Link to={ROUTES.HOME} className="flex items-center gap-2.5">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#1A73E8] to-[#22B3C9]">
              <HeartPulse className="h-6 w-6 text-white" />
            </span>
            <span className="leading-tight">
              <span className="block text-lg font-extrabold">MedIA Care</span>
              <span className="block text-xs text-white/60">media-care.cg</span>
            </span>
          </Link>
          <p className="mt-4 text-sm text-white/70">Mieux soigner. Une santé meilleure, dès demain.</p>
          <div className="mt-5 flex gap-2.5">
            {SOCIALS.map((social) => {
              const Icon = social.icon;
              return (
                <span
                  key={social.label}
                  aria-label={social.label}
                  title={`${social.label} — bientôt disponible`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/85"
                >
                  <Icon className="h-4 w-4" />
                </span>
              );
            })}
          </div>
        </div>

        <nav aria-label="Liens rapides">
          <h3 className="text-sm font-bold">Liens rapides</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/70">
            {QUICK_LINKS.map((link) => (
              <li key={link.label}>
                {link.to ? (
                  <Link to={link.to} className="transition-colors hover:text-white">
                    {link.label}
                  </Link>
                ) : link.href ? (
                  <a href={link.href} className="transition-colors hover:text-white">
                    {link.label}
                  </a>
                ) : (
                  <button type="button" onClick={() => scrollToSection(link.target ?? 'accueil')} className="transition-colors hover:text-white">
                    {link.label}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h3 className="text-sm font-bold">Nos spécialités</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/70">
            {SERVICES.map((service) => (
              <li key={service}>{service}</li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm text-white/70">
            <li>
              <a href="tel:+242065000000" className="flex items-center gap-3 transition-colors hover:text-white">
                <Phone className="h-4 w-4 shrink-0 text-[#5DA3FF]" /> +242 06 500 00 00
              </a>
            </li>
            <li>
              <a href="mailto:contact@media-care.cg" className="flex items-center gap-3 transition-colors hover:text-white">
                <Mail className="h-4 w-4 shrink-0 text-[#5DA3FF]" /> contact@media-care.cg
              </a>
            </li>
            <li className="flex items-center gap-3">
              <MapPin className="h-4 w-4 shrink-0 text-[#5DA3FF]" /> Brazzaville, Congo
            </li>
            <li className="flex items-center gap-3">
              <Clock className="h-4 w-4 shrink-0 text-[#5DA3FF]" /> Lun – Sam : 8h00 – 18h00
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className={`${landingContainer} flex flex-col items-center justify-between gap-3 py-5 text-xs text-white/60 sm:flex-row`}>
          <p>© {new Date().getFullYear()} MedIA Care. Tous droits réservés.</p>
          <div className="flex gap-5">
            <span>Politique de confidentialité</span>
            <span>Conditions d’utilisation</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
