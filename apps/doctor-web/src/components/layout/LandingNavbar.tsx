import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu,
  X,
  ChevronRight,
  Mail,
  Phone,
  HeartPulse,
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

const navLinks = [
  { label: 'Accueil', href: '#accueil' },
  { label: 'Contact', href: '#contact' },
];

export function LandingNavbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isLanding = location.pathname === '/';

  const goTo = (href: string) => {
    setMobileMenuOpen(false);
    if (href.startsWith('#')) {
      if (isLanding) {
        document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth' });
      } else {
        navigate('/' + href);
      }
      return;
    }
    navigate(href);
  };

  return (
    <header className="fixed top-0 z-50 w-full bg-white/95 shadow-sm shadow-gray-200/60 backdrop-blur-lg">
      <nav className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 2xl:max-w-[92rem] min-[1920px]:max-w-[110rem]">
        <Link to={ROUTES.HOME} className="flex shrink-0 items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-600 shadow-md shadow-primary-600/20">
            <HeartPulse className="h-5 w-5 text-white" />
          </div>
          <span className="font-display text-xl font-bold text-gray-900">
            MedIA <span className="text-primary-600">Care</span>
          </span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <button
              key={link.label}
              type="button"
              onClick={() => goTo(link.href)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:text-primary-600 lg:px-4"
            >
              {link.label}
            </button>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <Button variant="outline" asChild className="rounded-xl border-gray-200 font-medium">
            <Link to={ROUTES.LOGIN}>Connexion</Link>
          </Button>
          <Button asChild className="rounded-xl bg-primary-600 font-medium shadow-md shadow-primary-600/20 hover:bg-primary-700">
            <Link to={ROUTES.REGISTER} className="flex items-center gap-1.5">
              S’inscrire
              <ChevronRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-600 text-white shadow-md shadow-primary-600/25 md:hidden"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Ouvrir le menu"
        >
          <Menu className="h-6 w-6" />
        </button>
      </nav>

      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60] bg-black/45 md:hidden"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 left-0 z-[70] flex w-[78%] max-w-[340px] flex-col bg-[#0c1445] text-white md:hidden"
            >
              <div className="flex items-center justify-between px-5 py-5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-600">
                    <HeartPulse className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-lg font-extrabold uppercase tracking-[0.12em]">
                    MedIA Care
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-md p-1.5 text-white/80 hover:bg-white/10"
                  aria-label="Fermer le menu"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto px-2 pt-2">
                {[
                  ...navLinks,
                  { label: 'Connexion', href: ROUTES.LOGIN },
                  { label: 'Inscription', href: ROUTES.REGISTER },
                ].map((item, index, arr) => (
                  <div key={item.label} className="border-b border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        if (item.href.startsWith('mailto:')) {
                          window.location.href = item.href;
                          setMobileMenuOpen(false);
                          return;
                        }
                        goTo(item.href);
                      }}
                      className="flex w-full items-center justify-between px-4 py-4 text-left text-[15px] font-medium capitalize"
                    >
                      <span>{item.label}</span>
                      {index < arr.length - 1 && (
                        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-600">
                          <ChevronRight className="h-4 w-4" />
                        </span>
                      )}
                    </button>
                  </div>
                ))}

                <div className="space-y-4 px-4 py-8">
                  <a href="mailto:contact@media-care.cg" className="flex items-center gap-3 text-sm text-white/85">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-600">
                      <Mail className="h-4 w-4" />
                    </span>
                    contact@media-care.cg
                  </a>
                  <a href="tel:+242065000000" className="flex items-center gap-3 text-sm text-white/85">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-600">
                      <Phone className="h-4 w-4" />
                    </span>
                    +242 06 500 00 00
                  </a>
                </div>
              </nav>

              <div className="flex items-center gap-3 px-6 pb-8">
                {[Twitter, Facebook, Linkedin, Instagram].map((Icon, i) => (
                  <span
                    key={i}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white/80"
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                ))}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
