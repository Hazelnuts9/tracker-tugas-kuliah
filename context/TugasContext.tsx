import { hapusEventKalender } from "@/services/kalender";
import { ambilTugasDariApi } from "@/services/tugasService";
import type { Lampiran } from "@/types/lampiran";
import { Tugas } from "@/types/tugas";
import { getStatusBerikutnya } from "@/utils/status";
import { createContext, ReactNode, useContext, useState } from "react";

const dataAwal: Tugas[] = [
  {
    id: "1",
    judul: "Laporan Praktikum Modul 1",
    matkul: "Pemrograman Mobile",
    deadline: "2026-10-10",
    status: "belum",
  },
  {
    id: "2",
    judul: "Tugas Basis Data - Normalisasi",
    matkul: "Basis Data",
    deadline: "2026-10-08",
    status: "proses",
  },
  {
    id: "3",
    judul: "Essay Etika Profesi",
    matkul: "Etika Profesi",
    deadline: "2026-10-05",
    status: "selesai",
  },
  {
    id: "4",
    judul: "Implementasi Linked List",
    matkul: "Struktur Data",
    deadline: "2026-10-12",
    status: "proses",
  },
  {
    id: "5",
    judul: "Quiz Penjadwalan CPU",
    matkul: "Sistem Operasi",
    deadline: "2026-10-07",
    status: "selesai",
  },
  {
    id: "6",
    judul: "Dokumen SRS Aplikasi Kasir",
    matkul: "Rekayasa Perangkat Lunak",
    deadline: "2026-10-14",
    status: "belum",
  },
  {
    id: "7",
    judul: "Makalah Algoritma A*",
    matkul: "Kecerdasan Buatan",
    deadline: "2026-10-16",
    status: "proses",
  },
  {
    id: "8",
    judul: "Render Objek 3D Sederhana",
    matkul: "Grafika Komputer",
    deadline: "2026-10-18",
    status: "belum",
  },
  {
    id: "9",
    judul: "Latihan Query JOIN Oracle SQL",
    matkul: "Basis Data",
    deadline: "2026-10-06",
    status: "selesai",
  },
  {
    id: "10",
    judul: "Laporan Praktikum Modul 2",
    matkul: "Pemrograman Mobile",
    deadline: "2026-10-20",
    status: "belum",
  },
  {
    id: "11",
    judul: "Tugas Stack dan Queue",
    matkul: "Struktur Data",
    deadline: "2026-10-09",
    status: "selesai",
  },
  {
    id: "12",
    judul: "Studi Kasus Deadlock",
    matkul: "Sistem Operasi",
    deadline: "2026-10-13",
    status: "proses",
  },
  {
    id: "13",
    judul: "Diagram UML Use Case",
    matkul: "Rekayasa Perangkat Lunak",
    deadline: "2026-10-11",
    status: "proses",
  },
  {
    id: "14",
    judul: "Presentasi Kode Etik Profesi",
    matkul: "Etika Profesi",
    deadline: "2026-10-22",
    status: "belum",
  },
  {
    id: "15",
    judul: "Klasifikasi Sederhana dengan Decision Tree",
    matkul: "Kecerdasan Buatan",
    deadline: "2026-10-25",
    status: "belum",
  },
];

interface TugasContextType {
  daftarTugas: Tugas[];
  sedangMemuat: boolean;
  pesanError: string;
  tambahTugas: (
    judul: string,
    matkul: string,
    deadline: string,
    lampiran?: Lampiran[],
  ) => void;
  ubahStatus: (id: string) => void;
  hapusTugas: (id: string) => void;
  muatDariApi: () => void;
  simpanEventKalender: (id: string, eventId: string) => void;
}

// Papan pengumuman bersama: nilai default null
const TugasContext = createContext<TugasContextType | null>(null);

export function TugasProvider({ children }: { children: ReactNode }) {
  const [daftarTugas, setDaftarTugas] = useState<Tugas[]>(dataAwal);
  const [sedangMemuat, setSedangMemuat] = useState(false);
  const [pesanError, setPesanError] = useState("");

  function tambahTugas(
    judul: string,
    matkul: string,
    deadline: string,
    lampiran: Lampiran[] = [],
  ) {
    const tugasBaru: Tugas = {
      id: Date.now().toString(),
      judul,
      matkul,
      deadline,
      status: "belum",
      lampiran,
    };
    setDaftarTugas([tugasBaru, ...daftarTugas]);
  }

  function ubahStatus(id: string) {
    setDaftarTugas(
      daftarTugas.map((t) => {
        if (t.id !== id) return t;
        const statusBaru = getStatusBerikutnya(t.status);
        // Tugas selesai: hapus event di kalender HP, lalu lupakan ID-nya
        if (statusBaru === "selesai" && t.eventKalenderId) {
          hapusEventKalender(t.eventKalenderId);
          return { ...t, status: statusBaru, eventKalenderId: undefined };
        }
        return { ...t, status: statusBaru };
      }),
    );
  }

  // Simpan ID event kalender ke tugas, supaya bisa dihapus saat selesai
  function simpanEventKalender(id: string, eventId: string) {
    setDaftarTugas((lama) =>
      lama.map((t) => (t.id === id ? { ...t, eventKalenderId: eventId } : t)),
    );
  }

  function hapusTugas(id: string) {
    // Kalau tugas punya event di kalender HP, hapus juga event-nya
    const tugas = daftarTugas.find((t) => t.id === id);
    if (tugas?.eventKalenderId) {
      hapusEventKalender(tugas.eventKalenderId);
    }
    setDaftarTugas(daftarTugas.filter((t) => t.id !== id));
  }

  // Ambil tugas dari API memakai .then() / .catch() / .finally()
  function muatDariApi() {
    setSedangMemuat(true);
    setPesanError("");

    ambilTugasDariApi(10)
      .then((hasil) => {
        // Buang data API lama (id berawalan "api-"), pasang yang baru di depan
        setDaftarTugas((lama) => [
          ...hasil,
          ...lama.filter((t) => !t.id.startsWith("api-")),
        ]);
      })
      .catch((error: Error) => {
        setPesanError(error.message);
      })
      .finally(() => {
        setSedangMemuat(false);
      });
  }

  return (
    <TugasContext.Provider
      value={{
        daftarTugas,
        sedangMemuat,
        pesanError,
        tambahTugas,
        ubahStatus,
        hapusTugas,
        muatDariApi,
        simpanEventKalender,
      }}
    >
      {children}
    </TugasContext.Provider>
  );
}

// Hook buatan sendiri supaya pemakaian di halaman lebih singkat
export function useTugas(): TugasContextType {
  const konteks = useContext(TugasContext);
  if (konteks === null) {
    throw new Error("useTugas harus dipakai di dalam TugasProvider");
  }
  return konteks;
}
