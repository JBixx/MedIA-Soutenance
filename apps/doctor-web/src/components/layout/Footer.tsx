import { Link } from 'react-router-dom';
import {
  Facebook,
  Twitter,
  Linkedin,
  Instagram,
  Mail,
  Phone,
  MapPin,
  ArrowUpRight,
  Heart,
} from 'lucide-react';
import { ROUTES } from '@/constants/routes';

const quickLinks = [
  { label: 'Accueil', href: '/' },
  { label: 'Fonctionnalités', href: '/#fonctionnalites' },
  { label: 'Services', href: '/#services' },
  { label: 'Témoignages', href: '/#temoignages' },
  { label: 'Contact', href: '/#contact' },
];

const serviceLinks = [
  { label: 'Consultation Générale', href: '/#services' },
  { label: 'Suivi Chronique', href: '/#services' },
  { label: 'Pré-diagnostic IA', href: '/#services' },
  { label: 'Télé-urgence 24/7', href: '/#services' },
  { label: 'Espace Médecin', href: ROUTES.LOGIN },
];

const legalLinks = [
  { label: 'Mentions légales', href: '/mentions-legales' },
  { label: 'Politique de confidentialité', href: '/confidentialite' },
  { label: 'CGU', href: '/cgu' },
  { label: 'Cookies', href: '/cookies' },
];

const socialLinks = [
  { icon: Facebook, href: '#', label: 'Facebook' },
  { icon: Twitter, href: '#', label: 'Twitter' },
  { icon: Linkedin, href: '#', label: 'LinkedIn' },
  { icon: Instagram, href: '#', label: 'Instagram' },
];

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-950 text-white">
      {/* Main footer */}
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20 2xl:max-w-[92rem] min-[1920px]:max-w-[110rem]">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand column */}
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-600">
                <span className="text-lg font-extrabold text-white">M</span>
              </div>
              <span className="font-display text-xl font-bold text-white">
                MedIA Care
              </span>
            </div>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-gray-400">
              Plateforme de télémédecine congolaise connectant patients et
              médecins pour des consultations en ligne sécurisées, accessibles
              partout au Congo-Brazzaville, assistées par intelligence artificielle.
            </p>
            <div className="mt-6 flex gap-3">
              {socialLinks.map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-800/80 text-gray-400 transition-all hover:bg-primary-600 hover:text-white hover:shadow-lg hover:shadow-primary-600/20"
                >
                  <Icon className="h-4.5 w-4.5" />
                </a>
              ))}
            </div>
          </div>

          {/* Links columns */}
          <div className="lg:col-span-2">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Navigation
            </h3>
            <ul className="mt-5 space-y-3">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="group flex items-center gap-1 text-sm text-gray-400 transition-colors hover:text-white"
                  >
                    {link.label}
                    <ArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Services
            </h3>
            <ul className="mt-5 space-y-3">
              {serviceLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.href}
                    className="group flex items-center gap-1 text-sm text-gray-400 transition-colors hover:text-white"
                  >
                    {link.label}
                    <ArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact column */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Contact
            </h3>
            <ul className="mt-5 space-y-4">
              <li className="flex items-start gap-3 text-sm text-gray-400">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary-400" />
                <span>Avenue Amilcar Cabral, Centre-ville, Brazzaville, Congo</span>
              </li>
              <li className="flex items-center gap-3 text-sm text-gray-400">
                <Mail className="h-4 w-4 shrink-0 text-primary-400" />
                <a href="mailto:contact@media-care.cg" className="hover:text-white">
                  contact@media-care.cg
                </a>
              </li>
              <li className="flex items-center gap-3 text-sm text-gray-400">
                <Phone className="h-4 w-4 shrink-0 text-primary-400" />
                <a href="tel:+24206500000" className="hover:text-white">
                  +242 06 500 00 00
                </a>
              </li>
            </ul>

            {/* Newsletter hint */}
            <div className="mt-6 rounded-xl bg-gray-800/50 p-4">
              <p className="text-xs font-medium text-gray-300">
                Support disponible 24/7
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Notre équipe est à votre écoute à tout moment.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-gray-800/80">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row sm:px-6 lg:px-8 2xl:max-w-[92rem] min-[1920px]:max-w-[110rem]">
          <p className="flex items-center gap-1 text-sm text-gray-500">
            © {currentYear} MedIA Care. Fait avec{' '}
            <Heart className="h-3.5 w-3.5 fill-red-500 text-red-500" /> au
            Congo-Brazzaville.
          </p>
          <div className="flex flex-wrap items-center gap-6">
            {legalLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className="text-xs text-gray-500 transition-colors hover:text-gray-300"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
