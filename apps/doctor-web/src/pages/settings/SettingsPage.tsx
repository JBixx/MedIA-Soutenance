import { Bell, Shield, User } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/authStore';
import { getInitials } from '@/lib/utils';

export function SettingsPage() {
  const { user } = useAuthStore();

  return (
    <div className="space-y-5">
      <section className="preclinic-card relative overflow-hidden border-0 px-6 py-7 md:px-8">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,#2B8C7E_0%,#1E9E8E_100%)]" />
        <div className="absolute inset-0 opacity-10 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:16px_16px]" />
        <div className="relative z-10 max-w-[65%] text-white">
          <h2 className="text-2xl font-semibold md:text-[30px]">Paramètres du compte médecin</h2>
          <p className="mt-2 text-sm text-white/85 md:text-base">
            Personnalisez votre profil, vos notifications et la sécurité de votre espace professionnel.
          </p>
        </div>
        <img src="/images/medecin14.png" alt="Paramètres" className="absolute bottom-0 right-4 hidden h-[150px] w-[150px] object-contain md:block" />
      </section>

      {/* Profil */}
      <section className="preclinic-card p-6">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-[var(--text-primary)]">
          <User className="h-5 w-5" />
          Profil
        </h2>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <Avatar className="h-24 w-24">
            <AvatarImage src={user?.avatar} alt={user?.firstName} />
            <AvatarFallback className="text-2xl">
              {user ? getInitials(user.firstName, user.lastName) : 'DR'}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">
                Nom complet
              </label>
              <Input
                value={user ? `Dr. ${user.firstName} ${user.lastName}` : ''}
                readOnly
                className="h-11 rounded-xl border-[var(--border)] bg-[#FBFCFD]"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">
                Email
              </label>
              <Input
                value={user?.email ?? ''}
                readOnly
                className="h-11 rounded-xl border-[var(--border)] bg-[#FBFCFD]"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">
                Spécialité
              </label>
              <Input
                value={user?.specialty ?? ''}
                readOnly
                className="h-11 rounded-xl border-[var(--border)] bg-[#FBFCFD]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Notifications */}
      <section className="preclinic-card p-6">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-[var(--text-primary)]">
          <Bell className="h-5 w-5" />
          Notifications
        </h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-[var(--text-primary)]">Nouvelles urgences</p>
              <p className="text-sm text-[var(--text-secondary)]">
                Recevoir une alerte en cas d&apos;urgence
              </p>
            </div>
            <label className="relative inline-flex cursor-pointer items-center">
              <input type="checkbox" defaultChecked className="peer sr-only" />
              <div className="peer h-6 w-11 rounded-full bg-gray-200 after:absolute after:left-[2px] after:top-0.5 after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-[var(--primary)] peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:ring-4 peer-focus:ring-primary-300" />
            </label>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-[var(--text-primary)]">Rappels de consultation</p>
              <p className="text-sm text-[var(--text-secondary)]">
                Rappel 15 minutes avant chaque consultation
              </p>
            </div>
            <label className="relative inline-flex cursor-pointer items-center">
              <input type="checkbox" defaultChecked className="peer sr-only" />
              <div className="peer h-6 w-11 rounded-full bg-gray-200 after:absolute after:left-[2px] after:top-0.5 after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-[var(--primary)] peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:ring-4 peer-focus:ring-primary-300" />
            </label>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-[var(--text-primary)]">Résumés quotidiens</p>
              <p className="text-sm text-[var(--text-secondary)]">
                Recevoir un récapitulatif en fin de journée
              </p>
            </div>
            <label className="relative inline-flex cursor-pointer items-center">
              <input type="checkbox" className="peer sr-only" />
              <div className="peer h-6 w-11 rounded-full bg-gray-200 after:absolute after:left-[2px] after:top-0.5 after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-[var(--primary)] peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:ring-4 peer-focus:ring-primary-300" />
            </label>
          </div>
        </div>
      </section>

      {/* Sécurité */}
      <section className="preclinic-card p-6">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-[var(--text-primary)]">
          <Shield className="h-5 w-5" />
          Sécurité
        </h2>
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">
              Mot de passe actuel
            </label>
            <Input type="password" placeholder="••••••••" disabled className="h-11 rounded-xl border-[var(--border)] bg-[#FBFCFD]" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">
              Nouveau mot de passe
            </label>
            <Input type="password" placeholder="••••••••" disabled className="h-11 rounded-xl border-[var(--border)] bg-[#FBFCFD]" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">
              Confirmer le mot de passe
            </label>
            <Input type="password" placeholder="••••••••" disabled className="h-11 rounded-xl border-[var(--border)] bg-[#FBFCFD]" />
          </div>
          <Button disabled className="bg-[var(--primary)] hover:bg-[var(--primary)]">Changer le mot de passe</Button>
          <p className="text-sm text-[var(--text-secondary)]">
            Le changement de mot de passe sera disponible prochainement.
          </p>
        </div>
      </section>
    </div>
  );
}
