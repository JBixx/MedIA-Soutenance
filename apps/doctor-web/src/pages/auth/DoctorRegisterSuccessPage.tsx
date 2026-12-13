import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, HeartPulse } from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { Button } from '@/components/ui/button';
import { Celebration } from '@/components/common/Celebration';

interface RegisterSuccessState {
  firstName?: string;
  email?: string;
  specialty?: string;
}

/** Fin de candidature médecin : célébration + prochaines étapes de validation. */
export function DoctorRegisterSuccessPage() {
  const state = (useLocation().state ?? {}) as RegisterSuccessState;

  return (
    <div className="min-h-dvh bg-[var(--bg-main)]">
      <header className="absolute inset-x-0 top-0 z-10">
        <div className="flex h-[72px] items-center justify-between px-4 sm:px-8">
          <Link to={ROUTES.HOME} className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary)] shadow-lg shadow-[rgb(var(--primary-rgb)/0.35)]">
              <HeartPulse className="h-5 w-5 text-white" />
            </span>
            <span className="font-display text-lg font-bold text-[var(--text-primary)]">
              MedIA <span className="text-[var(--primary)]">Care</span>
            </span>
          </Link>
        </div>
      </header>

      <Celebration
        variant="page"
        title={state.firstName ? `Bienvenue, Dr ${state.firstName} !` : 'Votre compte est créé !'}
        subtitle="Votre candidature a bien été envoyée. Notre équipe vérifie votre dossier et vos documents sous 24 à 48 h ouvrées."
        details={[
          ...(state.email ? [{ label: 'Compte', value: state.email }] : []),
          ...(state.specialty ? [{ label: 'Spécialité', value: state.specialty }] : []),
          { label: 'Étape suivante', value: 'Vérification du dossier' },
          { label: 'Notification', value: 'Par e-mail dès la validation' },
        ]}
        actions={
          <>
            <Button asChild variant="outline" className="h-12 rounded-xl px-6">
              <Link to={ROUTES.HOME}>Retour à l’accueil</Link>
            </Button>
            <Button asChild className="h-12 gap-2 rounded-xl bg-[var(--primary)] px-6 font-semibold text-white hover:bg-[var(--primary-dark)]">
              <Link to={ROUTES.LOGIN}>
                Aller à la connexion <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </>
        }
        footnote="Vous pourrez vous connecter dès que votre compte aura été validé par l’administration."
      />
    </div>
  );
}
