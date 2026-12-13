import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { HeartPulse } from 'lucide-react';
import type { ContractInfo } from '@/services/api/contracts';

const formatFee = (fee?: number | null) =>
  fee ? `${new Intl.NumberFormat('fr-FR').format(fee)} FCFA` : 'le tarif renseigné dans son espace';

/**
 * Contrat de collaboration pré-rempli (format A4, imprimable / enregistrable en PDF).
 * Modèle de démonstration : à faire relire par un juriste avant une mise en production.
 */
export function ContractDocument({ info }: { info: ContractInfo }) {
  const today = format(new Date(), 'd MMMM yyyy', { locale: fr });
  const articles: Array<{ title: string; body: string[] }> = [
    {
      title: 'Objet',
      body: [
        `Le présent contrat définit les conditions dans lesquelles le Dr ${info.doctor_name} (« le Médecin ») réalise, via la plateforme MedIA Care (« la Plateforme »), des téléconsultations spécialisées à la demande d’établissements de santé partenaires.`,
      ],
    },
    {
      title: 'Engagements du Médecin',
      body: [
        'Exercer en conformité avec le code de déontologie médicale et être régulièrement inscrit à l’Ordre des médecins ; signaler sans délai toute suspension ou restriction d’exercice.',
        'Respecter le secret médical et ne consulter les dossiers patients que pour les demandes qu’il a acceptées.',
        'Tenir à jour ses disponibilités, honorer les rendez-vous acceptés ou prévenir l’établissement au plus tôt.',
        'Rédiger, pour chaque téléconsultation, les ordonnances et conclusions nécessaires à la continuité des soins.',
      ],
    },
    {
      title: 'Engagements de MedIA Care',
      body: [
        'Mettre à disposition une plateforme sécurisée (visio chiffrée, messagerie, ordonnances, gestion des demandes) et en assurer la maintenance.',
        'Fournir des outils d’aide à la décision (pré-analyse IA) présentés comme indicatifs : la décision médicale appartient exclusivement au Médecin.',
        'Assurer la facturation des établissements et le reversement des honoraires au Médecin.',
      ],
    },
    {
      title: 'Honoraires',
      body: [
        `Le Médecin fixe librement son tarif de téléconsultation, actuellement ${formatFee(info.consultation_fee)}. Les règlements des établissements sont reversés mensuellement, déduction faite des frais de service de la Plateforme communiqués au Médecin.`,
      ],
    },
    {
      title: 'Données personnelles et confidentialité',
      body: [
        'Les données de santé sont traitées conformément à la réglementation en vigueur sur la protection des données à caractère personnel. Chaque partie met en œuvre les mesures de sécurité adaptées et s’interdit toute réutilisation des données hors du cadre du présent contrat.',
      ],
    },
    {
      title: 'Durée et résiliation',
      body: [
        'Le contrat prend effet à sa validation par MedIA Care, pour une durée indéterminée. Chaque partie peut y mettre fin moyennant un préavis de trente (30) jours, sans préjudice des téléconsultations déjà programmées.',
      ],
    },
  ];

  return (
    <article className="contract-sheet mx-auto w-full max-w-[794px] bg-white px-6 py-8 print:max-w-none print:p-0 print:shadow-none font-serif text-[13px] leading-relaxed text-[#1f2937] shadow-[0_10px_40px_rgba(15,23,42,0.08)] sm:px-12 sm:py-12">
      <header className="flex items-start justify-between gap-4 border-b-2 border-[#1d4ed8] pb-4 font-sans">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#1d4ed8] text-white">
            <HeartPulse className="h-5 w-5" />
          </span>
          <div>
            <p className="text-base font-bold text-[#0f172a]">MedIA Care</p>
            <p className="text-[11px] text-[#64748b]">Plateforme de téléconsultation spécialisée</p>
          </div>
        </div>
        <div className="text-right text-[11px] text-[#64748b]">
          <p>
            Réf. <span className="font-semibold text-[#0f172a]">{info.reference}</span>
          </p>
          <p>Version {info.version}</p>
        </div>
      </header>

      <h1 className="mt-6 text-center font-sans text-lg font-bold uppercase tracking-wide text-[#0f172a]">
        Contrat de collaboration
      </h1>
      <p className="text-center font-sans text-xs text-[#64748b]">Téléconsultation spécialisée au profit des établissements de santé</p>

      <section className="mt-6 grid gap-3 font-sans text-xs sm:grid-cols-2">
        <div className="rounded-lg border border-[#cbd5e1] p-3">
          <p className="mb-1 font-semibold uppercase tracking-wide text-[#1d4ed8]">La Plateforme</p>
          <p>MedIA Care</p>
          <p>Brazzaville, République du Congo</p>
          <p>contact@media-care.cg</p>
        </div>
        <div className="rounded-lg border border-[#cbd5e1] p-3">
          <p className="mb-1 font-semibold uppercase tracking-wide text-[#1d4ed8]">Le Médecin</p>
          <p className="font-semibold">Dr {info.doctor_name}</p>
          <p>{info.specialty || 'Spécialité : ____________________'}</p>
          <p>{info.doctor_email}</p>
          <p>{[info.phone, info.city].filter(Boolean).join(' · ') || 'Téléphone / ville : ______________'}</p>
          <p className="mt-1">N° d’inscription à l’Ordre : ____________________</p>
        </div>
      </section>

      <div className="mt-6 space-y-4">
        {articles.map((article, index) => (
          <section key={article.title}>
            <h2 className="font-sans text-[13px] font-bold text-[#0f172a]">
              Article {index + 1} — {article.title}
            </h2>
            {article.body.length === 1 ? (
              <p className="mt-1 text-justify">{article.body[0]}</p>
            ) : (
              <ul className="mt-1 list-disc space-y-1 pl-5 text-justify">
                {article.body.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <p className="mt-6 font-sans text-xs">
        Fait en deux exemplaires, à ____________________, le {today}.
      </p>

      <section className="mt-4 grid gap-6 font-sans text-xs sm:grid-cols-2">
        {['Pour MedIA Care', `Le Médecin — Dr ${info.doctor_name}`].map((label) => (
          <div key={label}>
            <p className="font-semibold">{label}</p>
            <p className="text-[11px] italic text-[#64748b]">Mention « Lu et approuvé », date et signature</p>
            <div className="mt-2 h-24 rounded-lg border border-dashed border-[#94a3b8]" />
          </div>
        ))}
      </section>

      <p className="mt-6 border-t border-[#e2e8f0] pt-3 text-center font-sans text-[10px] text-[#94a3b8]">
        Paraphez chaque page. Document généré par MedIA Care — {info.reference}
      </p>
    </article>
  );
}
