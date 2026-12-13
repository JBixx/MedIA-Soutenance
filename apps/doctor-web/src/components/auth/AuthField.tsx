import { forwardRef, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { AlertCircle, ArrowBigUp, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AuthFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  id: string;
  label: string;
  icon?: ReactNode;
  error?: string;
  /** Lien ou action affiché à droite du libellé (ex. « Mot de passe oublié ? »). */
  labelAction?: ReactNode;
  /** Couleur d'accent du focus (vert MedIA Care par défaut). */
  accent?: 'primary' | 'hospital';
}

/**
 * Champ de formulaire des pages de connexion : fond blanc, bordure nette, halo de focus,
 * état d'erreur accessible, bascule d'affichage et alerte « Verr. Maj » pour les mots de passe.
 * Volontairement indépendant du thème sombre : les pages de connexion sont toujours claires.
 */
export const AuthField = forwardRef<HTMLInputElement, AuthFieldProps>(
  ({ id, label, icon, error, labelAction, accent = 'primary', type = 'text', className, onKeyUp, ...props }, ref) => {
    const isPassword = type === 'password';
    const [visible, setVisible] = useState(false);
    const [capsLock, setCapsLock] = useState(false);
    const errorId = `${id}-error`;

    const handleKeyUp = (event: KeyboardEvent<HTMLInputElement>) => {
      if (isPassword) setCapsLock(event.getModifierState?.('CapsLock') ?? false);
      onKeyUp?.(event);
    };

    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={id} className="text-sm font-medium text-[#344054]">
            {label}
          </label>
          {labelAction}
        </div>
        <div className="relative">
          {icon && (
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#98A2B3] [&>svg]:h-[18px] [&>svg]:w-[18px]">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            id={id}
            type={isPassword && visible ? 'text' : type}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            onKeyUp={handleKeyUp}
            className={cn(
              'auth-field h-12 w-full rounded-[10px] border bg-white text-[15px] text-[#101828] shadow-[0_1px_2px_rgba(16,24,40,0.05)] outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-[#98A2B3]',
              icon ? 'pl-11' : 'pl-3.5',
              isPassword ? 'pr-11' : 'pr-3.5',
              error
                ? 'border-[#F04438] focus:border-[#F04438] focus:shadow-[0_0_0_4px_rgba(240,68,56,0.15)]'
                : accent === 'hospital'
                  ? 'border-[#D0D5DD] hover:border-[#98A2B3] focus:border-[var(--primary-dark)] focus:shadow-[0_0_0_4px_rgba(30,107,95,0.16)]'
                  : 'border-[#D0D5DD] hover:border-[#98A2B3] focus:border-[var(--primary)] focus:shadow-[0_0_0_4px_rgb(var(--primary-rgb)/0.16)]',
              className
            )}
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#667085] transition-colors hover:bg-[#F2F4F7] hover:text-[#344054]"
              aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              aria-pressed={visible}
            >
              {visible ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
            </button>
          )}
        </div>
        {error ? (
          <p id={errorId} role="alert" className="flex items-center gap-1.5 text-[13px] text-[#D92D20]">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {error}
          </p>
        ) : (
          isPassword &&
          capsLock && (
            <p className="flex items-center gap-1.5 text-[13px] text-[#B54708]">
              <ArrowBigUp className="h-3.5 w-3.5 shrink-0" />
              Verr. Maj est activé
            </p>
          )
        )}
      </div>
    );
  }
);
AuthField.displayName = 'AuthField';
