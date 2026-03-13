import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';
import { changeDoctorPassword } from '@/services/api/auth';
import { useAuthStore } from '@/store/authStore';
import { ROUTES } from '@/constants/routes';

export function DoctorForcePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { error, success } = useToast();
  const navigate = useNavigate();
  const markDoctorPasswordChanged = useAuthStore((s) => s.markDoctorPasswordChanged);

  const handleSubmit = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      error('Tous les champs sont requis.');
      return;
    }
    if (newPassword.length < 8) {
      error('Le nouveau mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (newPassword !== confirmPassword) {
      error('La confirmation du mot de passe ne correspond pas.');
      return;
    }

    setIsSubmitting(true);
    try {
      await changeDoctorPassword(currentPassword, newPassword);
      markDoctorPasswordChanged();
      success('Mot de passe modifié. Bienvenue sur votre espace médecin.');
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch {
      error("Impossible de modifier le mot de passe. Vérifiez vos informations.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-md shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl font-bold text-gray-900">
            <ShieldCheck className="h-5 w-5 text-primary-600" />
            Changement de mot de passe requis
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            Pour sécuriser votre compte, vous devez changer votre mot de passe temporaire.
          </p>

          <div>
            <Label htmlFor="current_password">Mot de passe actuel</Label>
            <div className="relative mt-1">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                id="current_password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="pl-10"
                placeholder="Votre mot de passe temporaire"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="new_password">Nouveau mot de passe</Label>
            <Input
              id="new_password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="8 caractères minimum"
            />
          </div>

          <div>
            <Label htmlFor="confirm_password">Confirmer le mot de passe</Label>
            <Input
              id="confirm_password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Retapez le nouveau mot de passe"
            />
          </div>

          <Button onClick={handleSubmit} className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Mise à jour...' : 'Enregistrer le nouveau mot de passe'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
