import apiClient from '@/services/api/client';

export type ContractStatus = 'none' | 'submitted' | 'approved' | 'rejected';

export interface ContractInfo {
  status: ContractStatus;
  version: string;
  reference: string;
  submitted_at?: string | null;
  reviewed_at?: string | null;
  note?: string | null;
  file_name?: string | null;
  doctor_name: string;
  doctor_email: string;
  specialty?: string | null;
  city?: string | null;
  phone?: string | null;
  consultation_fee?: number | null;
}

export const CONTRACT_STATUS_LABEL: Record<ContractStatus, string> = {
  none: 'À fournir',
  submitted: 'Reçu — à vérifier',
  approved: 'Validé',
  rejected: 'À renvoyer',
};

export const CONTRACT_ACCEPT = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';

export async function fetchMyContract(): Promise<ContractInfo> {
  const { data } = await apiClient.get<ContractInfo>('/contracts/me');
  return data;
}

export async function uploadMyContract(file: File, onProgress?: (percent: number) => void): Promise<ContractInfo> {
  const form = new FormData();
  form.append('file', file);
  const { data } = await apiClient.post<ContractInfo>('/contracts/me', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
    onUploadProgress: (event) => {
      if (onProgress && event.total) onProgress(Math.round((event.loaded / event.total) * 100));
    },
  });
  return data;
}

async function openBlob(url: string) {
  // Fichier protégé (jeton requis) : récupéré puis enregistré localement. Un téléchargement n'est
  // pas bloqué par les navigateurs, contrairement à une fenêtre ouverte après un appel réseau.
  const { data, headers } = await apiClient.get<Blob>(url, { responseType: 'blob', timeout: 120000 });
  const blob = new Blob([data], { type: String(headers['content-type'] || 'application/octet-stream') });
  const disposition = String(headers['content-disposition'] || '');
  const name = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition)?.[1] ?? 'contrat';
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = decodeURIComponent(name);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
}

export const openMyContractFile = () => openBlob('/contracts/me/file');

export async function fetchDoctorContract(doctorId: string): Promise<ContractInfo> {
  const { data } = await apiClient.get<ContractInfo>(`/contracts/${doctorId}`);
  return data;
}

export const openDoctorContractFile = (doctorId: string) => openBlob(`/contracts/${doctorId}/file`);

export async function reviewDoctorContract(
  doctorId: string,
  decision: 'approved' | 'rejected',
  note?: string
): Promise<ContractInfo> {
  const { data } = await apiClient.post<ContractInfo>(`/contracts/${doctorId}/review`, { decision, note });
  return data;
}
