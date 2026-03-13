import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { HeroBanner } from '@/components/ui/HeroBanner';
import { useToast } from '@/components/ui/toast';
import {
  fetchAdminProfile,
  updateAdminProfile,
  type AdminProfile,
} from '@/services/api/admin';
import { isAxiosError } from 'axios';

const accountSchema = z
  .object({
    first_name: z.string().min(2, 'Prénom invalide'),
    last_name: z.string().min(2, 'Nom invalide'),
    email: z.string().email('Email invalide'),
    current_password: z.string().optional(),
    new_password: z.string().optional().refine((value) => !value || value.length >= 8, {
      message: 'Le nouveau mot de passe doit contenir au moins 8 caractères',
    }),
  })
  .refine(
    (data) => {
      if (data.new_password && data.new_password.length > 0) {
        return !!data.current_password && data.current_password.length > 0;
      }
      return true;
    },
    {
      message: 'Le mot de passe actuel est requis pour définir un nouveau mot de passe',
      path: ['current_password'],
    }
  );

type AccountForm = z.infer<typeof accountSchema>;

export function AdminAccountPage() {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const { success, error } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AccountForm>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      first_name: '',
      last_name: '',
      email: '',
      current_password: '',
      new_password: '',
    },
  });

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      try {
        const response = await fetchAdminProfile();
        setProfile(response);
        reset({
          first_name: response.first_name,
          last_name: response.last_name,
          email: response.email,
          current_password: '',
          new_password: '',
        });
      } catch (err) {
        const message = isAxiosError(err)
          ? err.response?.data?.detail ?? 'Impossible de charger votre profil administrateur'
          : 'Impossible de charger votre profil administrateur';
        error(message);
      } finally {
        setLoading(false);
      }
    };
    void loadProfile();
  }, [reset]);

  const onSubmit = async (data: AccountForm) => {
    try {
      const payload = {
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        current_password: data.current_password || undefined,
        new_password: data.new_password || undefined,
      };
      const updated = await updateAdminProfile(payload);
      setProfile(updated);
      reset({
        first_name: updated.first_name,
        last_name: updated.last_name,
        email: updated.email,
        current_password: '',
        new_password: '',
      });
      success('Compte administrateur mis à jour avec succès');
    } catch (err) {
      const message = isAxiosError(err)
        ? err.response?.data?.detail ?? 'Échec de la mise à jour du compte'
        : 'Échec de la mise à jour du compte';
      error(message);
    }
  };

  if (loading) {
    return <p className="text-sm text-[var(--text-secondary)]">Chargement du compte administrateur...</p>;
  }

  return (
    <div className="space-y-5">
      <HeroBanner
        title="Gestion de mon compte admin"
        subtitle="Mettez à jour vos informations personnelles et votre mot de passe."
        imageSrc="/images/docteur1.png"
        imageAlt="Illustration compte admin"
      />

      <section className="preclinic-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">Informations du compte</h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">Mise a jour securisee des informations administrateur.</p>
          </div>
          {profile && (
            <div className="rounded-xl border border-[var(--border)] bg-[#FBFCFD] px-3 py-2 text-right">
              <p className="text-xs text-[var(--text-secondary)]">Statut</p>
              <p className="text-sm font-semibold text-[var(--text-primary)]">{profile.is_active ? 'Actif' : 'Inactif'}</p>
            </div>
          )}
        </div>
        <div className="mt-5">
          <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="first_name" className="text-[var(--text-secondary)]">Prénom</Label>
                <Input id="first_name" {...register('first_name')} className="mt-1 h-11 rounded-xl border-[var(--border)] bg-[#FBFCFD]" />
                {errors.first_name && <p className="mt-1 text-xs text-red-500">{errors.first_name.message}</p>}
              </div>
              <div>
                <Label htmlFor="last_name" className="text-[var(--text-secondary)]">Nom</Label>
                <Input id="last_name" {...register('last_name')} className="mt-1 h-11 rounded-xl border-[var(--border)] bg-[#FBFCFD]" />
                {errors.last_name && <p className="mt-1 text-xs text-red-500">{errors.last_name.message}</p>}
              </div>
            </div>

            <div>
              <Label htmlFor="email" className="text-[var(--text-secondary)]">Email administrateur</Label>
              <Input id="email" type="email" {...register('email')} className="mt-1 h-11 rounded-xl border-[var(--border)] bg-[#FBFCFD]" />
              {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="current_password" className="text-[var(--text-secondary)]">Mot de passe actuel</Label>
                <Input id="current_password" type="password" {...register('current_password')} className="mt-1 h-11 rounded-xl border-[var(--border)] bg-[#FBFCFD]" />
                {errors.current_password && (
                  <p className="mt-1 text-xs text-red-500">{errors.current_password.message}</p>
                )}
              </div>
              <div>
                <Label htmlFor="new_password" className="text-[var(--text-secondary)]">Nouveau mot de passe</Label>
                <Input id="new_password" type="password" {...register('new_password')} className="mt-1 h-11 rounded-xl border-[var(--border)] bg-[#FBFCFD]" />
                {errors.new_password && <p className="mt-1 text-xs text-red-500">{errors.new_password.message}</p>}
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={isSubmitting} className="bg-[var(--primary)] hover:bg-[var(--primary-dark)]">
                {isSubmitting ? 'Mise à jour...' : 'Enregistrer les modifications'}
              </Button>
            </div>
          </form>

          {profile && <p className="mt-4 text-xs text-[var(--text-secondary)]">Compte actif: {profile.is_active ? 'Oui' : 'Non'}</p>}
        </div>
      </section>
    </div>
  );
}
