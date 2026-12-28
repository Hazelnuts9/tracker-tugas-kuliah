//type dan array of object
import type { Lampiran } from "./lampiran";

export type StatusTugas = "belum" | "proses" | "selesai";

export interface Tugas {
  readonly id: string;
  judul: string;
  matkul: string;
  deadline: string;
  status: StatusTugas;
  lampiran?: Lampiran[];
  eventKalenderId?: string;
  // ID notifikasi terjadwal (seperti nomor resi) supaya bisa dibatalkan saat tugas selesai/dihapus
  notifikasiIds?: string[];
}