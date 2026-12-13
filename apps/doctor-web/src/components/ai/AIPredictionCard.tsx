import { AlertTriangle, BrainCircuit, FlaskConical, HeartPulse, Info, Loader2, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AIPrediction } from '@/services/api/ai';

const TRIAGE_TONE: Record<number, string> = {
  1: 'bg-[var(--tone-pink-bg)] text-[var(--tone-pink-fg)]',
  2: 'bg-[var(--tone-pink-bg)] text-[var(--tone-pink-fg)]',
  3: 'bg-[var(--tone-amber-bg)] text-[var(--tone-amber-fg)]',
  4: 'bg-[var(--tone-teal-bg)] text-[var(--tone-teal-fg)]',
  5: 'bg-[var(--tone-green-bg)] text-[var(--tone-green-fg)]',
};

function formatProbability(probability: number) {
  const percent = probability * 100;
  if (percent > 0 && percent < 1) return '< 1 %';
  return `${Math.round(percent)} %`;
}

function riskColor(score: number) {
  if (score >= 60) return '#E05573';
  if (score >= 40) return '#F2B544';
  if (score >= 20) return '#3AA99A';
  return '#4CAF82';
}

interface Props {
  prediction: AIPrediction | null;
  loading?: boolean;
  onReanalyse?: () => void;
  compact?: boolean;
}

/** Présentation d'une pré-analyse IA (simulation ou modèle branché). */
export function AIPredictionCard({ prediction, loading, onReanalyse, compact }: Props) {
  if (loading && !prediction) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-[var(--surface-muted)] px-4 py-3 text-sm text-[var(--text-secondary)]">
        <Loader2 className="h-4 w-4 animate-spin" /> Analyse IA en cours…
      </p>
    );
  }
  if (!prediction) return null;
  const color = riskColor(prediction.risk_score);

  return (
    <section className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <BrainCircuit className="h-4 w-4 text-[var(--primary)]" />
          Pré-analyse IA
          {prediction.simulated ? (
            <span
              title="Le modèle IA n’a pas répondu : résultat du moteur à règles de secours."
              className="rounded-full bg-[var(--tone-violet-bg)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--tone-violet-fg)]"
            >
              Simulation
            </span>
          ) : (
            <span className="rounded-full bg-[var(--tone-teal-bg)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--tone-teal-fg)]">
              Modèle IA
            </span>
          )}
          {prediction.uncertain && (
            <span
              title={prediction.model_status ?? 'Probabilité maximale sous le seuil de confiance du modèle'}
              className="rounded-full bg-[var(--tone-amber-bg)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--tone-amber-fg)]"
            >
              Incertain
            </span>
          )}
        </p>
        <div className="flex items-center gap-2">
          <span className={cn('rounded-full px-2.5 py-1 text-xs font-semibold', TRIAGE_TONE[prediction.triage_level])}>
            Triage {prediction.triage_level}/5 · {prediction.triage_label}
          </span>
          {onReanalyse && (
            <button
              type="button"
              onClick={onReanalyse}
              disabled={loading}
              aria-label="Relancer l’analyse"
              title="Relancer l’analyse"
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] disabled:opacity-50"
            >
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
            </button>
          )}
        </div>
      </header>

      <div>
        <div className="mb-1 flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>Score de risque</span>
          <span className="font-semibold tabular-nums" style={{ color }}>
            {prediction.risk_score}/100
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={prediction.risk_score} aria-label="Score de risque">
          <div className="h-full rounded-full transition-all" style={{ width: `${prediction.risk_score}%`, backgroundColor: color }} />
        </div>
        <p className="mt-2 text-sm text-[var(--text-primary)]">{prediction.summary}</p>
      </div>

      {(prediction.red_flags.length > 0 || prediction.vitals_alerts.length > 0) && (
        <div className="flex flex-wrap gap-1.5">
          {prediction.red_flags.map((flag) => (
            <span key={flag} className="inline-flex items-center gap-1 rounded-full bg-[var(--tone-pink-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--tone-pink-fg)]">
              <AlertTriangle className="h-3 w-3" />
              {flag}
            </span>
          ))}
          {prediction.vitals_alerts.map((alert) => (
            <span key={alert} className="inline-flex items-center gap-1 rounded-full bg-[var(--tone-amber-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--tone-amber-fg)]">
              <HeartPulse className="h-3 w-3" />
              {alert}
            </span>
          ))}
        </div>
      )}

      {prediction.hypotheses.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">Hypothèses</p>
          {prediction.hypotheses.map((hypothesis) => (
            <div key={hypothesis.condition}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium text-[var(--text-primary)]">{hypothesis.condition}</span>
                <span className="tabular-nums text-[var(--text-secondary)]">{formatProbability(hypothesis.probability)}</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${Math.round(hypothesis.probability * 100)}%` }} />
              </div>
              {!compact && hypothesis.rationale.length > 0 && (
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">{hypothesis.rationale.join(' · ')}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {!compact && prediction.recommended_exams.length > 0 && (
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            <FlaskConical className="h-3.5 w-3.5" /> Examens suggérés
          </p>
          <div className="flex flex-wrap gap-1.5">
            {prediction.recommended_exams.map((exam) => (
              <span key={exam} className="rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] text-[var(--text-primary)]">
                {exam}
              </span>
            ))}
          </div>
        </div>
      )}

      {!compact && (prediction.input_signals?.length ?? 0) > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">Éléments analysés par le modèle</p>
          <div className="flex flex-wrap gap-1.5">
            {prediction.input_signals!.map((signal) => (
              <span key={signal} className="rounded-full border border-[var(--border)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]">
                {signal}
              </span>
            ))}
          </div>
        </div>
      )}

      {(prediction.assumptions?.length ?? 0) > 0 && (
        <ul className="space-y-1 rounded-lg bg-[var(--surface-muted)] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
          {prediction.assumptions!.map((assumption) => (
            <li key={assumption} className="flex items-start gap-1.5">
              <Info className="mt-0.5 h-3 w-3 shrink-0" />
              {assumption}
            </li>
          ))}
        </ul>
      )}

      <p className="border-t border-[var(--border)] pt-2 text-[11px] text-[var(--text-muted)]">
        {prediction.disclaimer} · Confiance : {prediction.confidence} · {prediction.model}
      </p>
    </section>
  );
}
